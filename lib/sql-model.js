import { randomBytes } from "node:crypto";
import { Query as MingoQuery, Aggregator } from "mingo";
import { ensureDocumentTable } from "@/lib/sql-db";

const registry = globalThis.__mrCreativistSqlModels ?? new Map();
globalThis.__mrCreativistSqlModels = registry;
const knownTables = {
  User: "users", Course: "courses", Product: "products", ConsultingService: "consultingservices",
  CourseCommunityMessage: "coursecommunitymessages"
};

const clone = (value) => value == null ? value : structuredClone(value);
const idString = (value) => String(value?._id ?? value?.id ?? value ?? "");
const objectId = () => randomBytes(12).toString("hex");

function normalize(value) {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalize(item)]));
  }
  return value;
}

function getPath(object, path) {
  return String(path).split(".").reduce((value, key) => value?.[key], object);
}

function setPath(object, path, value) {
  const keys = String(path).split(".");
  const last = keys.pop();
  const target = keys.reduce((item, key) => item[key] ??= {}, object);
  target[last] = clone(value);
}

function unsetPath(object, path) {
  const keys = String(path).split(".");
  const last = keys.pop();
  const target = keys.reduce((item, key) => item?.[key], object);
  if (target) delete target[last];
}

function applyUpdate(document, update, inserting = false) {
  if (!update || typeof update !== "object") return document;
  const hasOperators = Object.keys(update).some((key) => key.startsWith("$"));
  if (!hasOperators) return { ...document, ...clone(update), _id: document._id };
  for (const [operator, values] of Object.entries(update)) {
    if (operator === "$set" || (operator === "$setOnInsert" && inserting)) {
      for (const [path, value] of Object.entries(values)) setPath(document, path, value);
    } else if (operator === "$unset") {
      for (const path of Object.keys(values)) unsetPath(document, path);
    } else if (operator === "$inc") {
      for (const [path, value] of Object.entries(values)) setPath(document, path, Number(getPath(document, path) ?? 0) + Number(value));
    } else if (operator === "$push") {
      for (const [path, value] of Object.entries(values)) {
        const current = Array.isArray(getPath(document, path)) ? getPath(document, path) : [];
        const additions = value?.$each ? value.$each : [value];
        setPath(document, path, [...current, ...clone(additions)]);
      }
    } else if (operator === "$addToSet") {
      for (const [path, value] of Object.entries(values)) {
        const current = Array.isArray(getPath(document, path)) ? [...getPath(document, path)] : [];
        const additions = value?.$each ? value.$each : [value];
        for (const item of additions) if (!current.some((existing) => idString(existing) === idString(item))) current.push(clone(item));
        setPath(document, path, current);
      }
    } else if (operator === "$pull") {
      for (const [path, value] of Object.entries(values)) {
        const current = Array.isArray(getPath(document, path)) ? getPath(document, path) : [];
        setPath(document, path, current.filter((item) => idString(item) !== idString(value)));
      }
    }
  }
  return document;
}

function project(document, specification) {
  // Mongoose populate() returns null when a referenced document no longer
  // exists. Preserve that contract instead of trying to project fields from
  // undefined; stale foreign keys are valid historical data and must not
  // crash every page that reads them.
  if (document == null) return null;
  if (!specification) return document;
  const fields = typeof specification === "string" ? specification.split(/\s+/).filter(Boolean) : Object.keys(specification);
  const included = fields.filter((field) => !field.startsWith("-") && specification[field] !== 0);
  if (!included.length) {
    const copy = clone(document);
    for (const field of fields) if (field.startsWith("-")) unsetPath(copy, field.slice(1));
    return copy;
  }
  const output = { _id: document._id };
  for (const field of included) {
    const value = getPath(document, field.replace(/^\+/, ""));
    if (value !== undefined) setPath(output, field.replace(/^\+/, ""), value);
  }
  return output;
}

async function loadAll(model) {
  const pool = await ensureDocumentTable(model.tableName);
  const [rows] = await pool.query(`SELECT document FROM \`${model.tableName}\``);
  return rows.map((row) => typeof row.document === "string" ? JSON.parse(row.document) : row.document);
}

async function persist(model, document) {
  const pool = await ensureDocumentTable(model.tableName);
  const now = new Date().toISOString();
  const data = normalize({ ...document, _id: idString(document._id) || objectId(), updatedAt: now, createdAt: document.createdAt ?? now });
  await pool.execute(
    `INSERT INTO \`${model.tableName}\` (id, document, created_at, updated_at) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE document=VALUES(document), created_at=VALUES(created_at), updated_at=VALUES(updated_at)`,
    [data._id, JSON.stringify(data), data.createdAt ? new Date(data.createdAt) : null, data.updatedAt ? new Date(data.updatedAt) : null]
  );
  return data;
}

function asDocument(model, raw) {
  if (!raw) return raw;
  const value = clone(raw);
  Object.defineProperties(value, {
    save: { enumerable: false, value: async function () { Object.assign(this, await persist(model, this)); return this; } },
    toObject: { enumerable: false, value: function () { return clone({ ...this }); } },
    toJSON: { enumerable: false, value: function () { return clone({ ...this }); } }
  });
  return value;
}

class SqlQuery {
  constructor(model, operation, filter = {}, payload) {
    this.model = model; this.operation = operation; this.filter = filter ?? {}; this.payload = payload;
    this.options = { sort: null, skip: 0, limit: null, select: null, lean: false, populates: [] };
  }
  select(value) { this.options.select = value; return this; }
  sort(value) { this.options.sort = value; return this; }
  skip(value) { this.options.skip = Number(value); return this; }
  limit(value) { this.options.limit = Number(value); return this; }
  lean() { this.options.lean = true; return this; }
  session() { return this; }
  populate(path, select, model) {
    this.options.populates.push(typeof path === "object" ? path : { path, select, model }); return this;
  }
  async exec() {
    const all = await loadAll(this.model);
    let matches = new MingoQuery(normalize(this.filter)).find(all).all();
    if (this.operation === "count") return matches.length;
    if (this.operation === "distinct") return [...new Set(matches.flatMap((item) => getPath(item, this.payload) ?? []))];
    if (this.operation === "deleteMany") return this.model._delete(matches);
    if (this.operation === "deleteOne") return this.model._delete(matches.slice(0, 1));
    if (this.operation === "updateMany") {
      for (const item of matches) await persist(this.model, applyUpdate(item, this.payload));
      return { acknowledged: true, matchedCount: matches.length, modifiedCount: matches.length };
    }
    if (this.operation === "updateOne") {
      const item = matches[0]; if (item) await persist(this.model, applyUpdate(item, this.payload));
      return { acknowledged: true, matchedCount: item ? 1 : 0, modifiedCount: item ? 1 : 0 };
    }
    if (this.options.sort) matches = new Aggregator([{ $sort: this.options.sort }]).run(matches);
    matches = matches.slice(this.options.skip, this.options.limit == null ? undefined : this.options.skip + this.options.limit);
    if (this.operation === "one" || this.operation === "oneDelete" || this.operation === "oneUpdate") {
      let item = matches[0] ?? null;
      if (this.operation === "oneDelete" && item) { await this.model._delete([item]); }
      if (this.operation === "oneUpdate") {
        const upsert = this.payload?.options?.upsert;
        if (!item && upsert) item = applyUpdate({ ...normalize(this.filter), _id: objectId() }, this.payload.update, true);
        else if (item) item = applyUpdate(item, this.payload.update);
        if (item) item = await persist(this.model, item);
      }
      matches = item ? [item] : [];
    }
    for (const population of this.options.populates) {
      const configuredTarget = this.model.relationships?.[population.path];
      const target = population.model ?? registry.get(population.path) ??
        (typeof configuredTarget === "string"
          ? (registry.get(configuredTarget) ?? (knownTables[configuredTarget] ? createSqlModel(configuredTarget, knownTables[configuredTarget]) : null))
          : configuredTarget);
      if (!target) continue;
      const related = await loadAll(target);
      for (const item of matches) {
        const value = getPath(item, population.path);
        if (Array.isArray(value)) setPath(item, population.path, value.map((id) => related.find((row) => idString(row._id) === idString(id))).filter(Boolean).map((row) => project(row, population.select)));
        else setPath(item, population.path, project(related.find((row) => idString(row._id) === idString(value)), population.select));
      }
    }
    matches = matches.map((item) => project(item, this.options.select));
    if (this.operation.startsWith("one")) return matches[0] ? (this.options.lean ? clone(matches[0]) : asDocument(this.model, matches[0])) : null;
    return this.options.lean ? clone(matches) : matches.map((item) => asDocument(this.model, item));
  }
  then(resolve, reject) { return this.exec().then(resolve, reject); }
  catch(reject) { return this.exec().catch(reject); }
}

/**
 * Mongoose-compatible SQL document model.
 * @returns {import("mongoose").Model<Record<string, any>>}
 */
export function createSqlModel(name, tableName, relationships = {}) {
  class SqlModel {
    static modelName = name;
    static tableName = tableName;
    static relationships = relationships;
    static find(filter = {}) { return new SqlQuery(this, "many", filter); }
    static findOne(filter = {}) { return new SqlQuery(this, "one", filter); }
    static findById(id) { return this.findOne({ _id: idString(id) }); }
    static countDocuments(filter = {}) { return new SqlQuery(this, "count", filter); }
    static async exists(filter = {}) { return Boolean(await this.findOne(filter).lean()); }
    static distinct(field, filter = {}) { return new SqlQuery(this, "distinct", filter, field); }
    static updateOne(filter, update) { return new SqlQuery(this, "updateOne", filter, update); }
    static updateMany(filter, update) { return new SqlQuery(this, "updateMany", filter, update); }
    static deleteOne(filter) { return new SqlQuery(this, "deleteOne", filter); }
    static deleteMany(filter) { return new SqlQuery(this, "deleteMany", filter); }
    static findOneAndUpdate(filter, update, options = {}) { return new SqlQuery(this, "oneUpdate", filter, { update, options }); }
    static findByIdAndUpdate(id, update, options = {}) { return this.findOneAndUpdate({ _id: idString(id) }, update, options); }
    static findOneAndDelete(filter) { return new SqlQuery(this, "oneDelete", filter); }
    static findByIdAndDelete(id) { return this.findOneAndDelete({ _id: idString(id) }); }
    static async create(value) {
      if (Array.isArray(value)) return Promise.all(value.map((item) => this.create(item)));
      return asDocument(this, await persist(this, { ...clone(value), _id: idString(value?._id) || objectId() }));
    }
    static async insertMany(values) { return Promise.all(values.map((value) => this.create(value))); }
    static async aggregate(pipeline = []) { return new Aggregator(pipeline).run(await loadAll(this)); }
    static async bulkWrite(operations = []) {
      for (const operation of operations) {
        if (operation.updateOne) await this.updateOne(operation.updateOne.filter, operation.updateOne.update);
        if (operation.deleteOne) await this.deleteOne(operation.deleteOne.filter);
        if (operation.insertOne) await this.create(operation.insertOne.document);
      }
      return { acknowledged: true };
    }
    static async _delete(items) {
      if (!items.length) return { acknowledged: true, deletedCount: 0 };
      const pool = await ensureDocumentTable(this.tableName);
      const ids = items.map((item) => idString(item._id));
      await pool.query(`DELETE FROM \`${this.tableName}\` WHERE id IN (${ids.map(() => "?").join(",")})`, ids);
      return { acknowledged: true, deletedCount: ids.length };
    }
  }
  registry.set(name, SqlModel);
  registry.set(tableName, SqlModel);
  return /** @type {any} */ (SqlModel);
}

export const isValidObjectId = (value) => /^[a-f\d]{24}$/i.test(idString(value));
export const newObjectId = (value) => value ? idString(value) : objectId();
