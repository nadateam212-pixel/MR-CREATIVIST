"use client";

import type { SyntheticEvent } from "react";

function blockPointer(event: SyntheticEvent) {
  event.preventDefault();
  event.stopPropagation();
}

export function ProtectedVideoOverlays() {
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-20 h-[18%] min-h-14 cursor-default bg-transparent"
        onClick={blockPointer}
        onDoubleClick={blockPointer}
        onContextMenu={blockPointer}
        onMouseDown={blockPointer}
        onPointerDown={blockPointer}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-20 h-[18%] min-h-16 cursor-default bg-transparent"
        onClick={blockPointer}
        onDoubleClick={blockPointer}
        onContextMenu={blockPointer}
        onMouseDown={blockPointer}
        onPointerDown={blockPointer}
      />
    </>
  );
}
