export type SqlDocument = any;

export interface SqlQuery<T> extends PromiseLike<T> {
  select(value: any): SqlQuery<T>;
  sort(value: any): SqlQuery<T>;
  skip(value: number): SqlQuery<T>;
  limit(value: number): SqlQuery<T>;
  lean<U = T>(): SqlQuery<U>;
  session(value?: any): SqlQuery<T>;
  populate(path: any, select?: any, model?: any): SqlQuery<T>;
  exec(): Promise<T>;
}

export interface SqlModel {
  modelName: string;
  tableName: string;
  find<T = SqlDocument[]>(filter?: any): SqlQuery<T>;
  findOne<T = SqlDocument | null>(filter?: any): SqlQuery<T>;
  findById<T = SqlDocument | null>(id: any): SqlQuery<T>;
  countDocuments(filter?: any): SqlQuery<number>;
  distinct<T = any[]>(field: string, filter?: any): SqlQuery<T>;
  exists(filter?: any): Promise<boolean>;
  updateOne(filter: any, update: any, options?: any): SqlQuery<any>;
  updateMany(filter: any, update: any, options?: any): SqlQuery<any>;
  deleteOne(filter: any, options?: any): SqlQuery<any>;
  deleteMany(filter: any, options?: any): SqlQuery<any>;
  findOneAndUpdate<T = SqlDocument | null>(filter: any, update: any, options?: any): SqlQuery<T>;
  findByIdAndUpdate<T = SqlDocument | null>(id: any, update: any, options?: any): SqlQuery<T>;
  findOneAndDelete<T = SqlDocument | null>(filter: any): SqlQuery<T>;
  findByIdAndDelete<T = SqlDocument | null>(id: any): SqlQuery<T>;
  create<T = SqlDocument>(value: any): Promise<T>;
  insertMany<T = SqlDocument>(values: any[]): Promise<T[]>;
  aggregate<T = SqlDocument>(pipeline?: any[]): Promise<T[]>;
  bulkWrite(operations?: any[], options?: any): Promise<any>;
}

export function createSqlModel(name: string, tableName: string, relationships?: Record<string, string>): SqlModel;
export function isValidObjectId(value: any): boolean;
export function newObjectId(value?: any): string;
