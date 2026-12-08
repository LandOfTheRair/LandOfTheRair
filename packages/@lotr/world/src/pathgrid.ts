import * as Pathfinder from 'pathfinding';

type SearchNode = Pathfinder.Node & {
  opened?: boolean;
  closed?: boolean;
  parent?: SearchNode;
  g?: number;
  h?: number;
  f?: number;
};

// The finders write search state onto grid nodes. Instead of cloning the whole
// map per search, this grid records the nodes a search reaches and resets them.
export class ReusablePathGrid extends Pathfinder.Grid {
  private touched: SearchNode[] = [];
  private regions?: Int32Array;

  override setWalkableAt(x: number, y: number, walkable: boolean): void {
    super.setWalkableAt(x, y, walkable);
    this.regions = undefined;
  }

  override getNeighbors(
    node: Pathfinder.Node,
    diagonalMovement: Pathfinder.DiagonalMovement,
  ): Pathfinder.Node[] {
    const neighbors = super.getNeighbors(node, diagonalMovement);
    for (const neighbor of neighbors) this.touched.push(neighbor);
    return neighbors;
  }

  public findPath(
    finder: Pathfinder.Finder,
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    forceEndWalkable = false,
  ): [number, number][] {
    const endNode = this.getNodeAt(endX, endY);
    const startNode = this.getNodeAt(startX, startY);

    // A* floods everything it can reach before giving up, so skip searches that can never connect
    // missing nodes skip the check so invalid coordinates still throw as before
    if (
      startNode &&
      endNode &&
      this.cannotConnect(startX, startY, endX, endY, forceEndWalkable)
    ) {
      return [];
    }

    const endWasWalkable = endNode.walkable;
    if (forceEndWalkable) endNode.walkable = true;

    this.touched.push(startNode);

    try {
      return finder.findPath(startX, startY, endX, endY, this) as [
        number,
        number,
      ][];
    } finally {
      endNode.walkable = endWasWalkable;
      this.resetTouched();
    }
  }

  private cannotConnect(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    forceEndWalkable: boolean,
  ): boolean {
    const distance = Math.max(Math.abs(startX - endX), Math.abs(startY - endY));

    // a search only steps onto walkable tiles, so it can only end on a wall it starts on
    if (distance > 0 && !forceEndWalkable && !this.isWalkableAt(endX, endY)) {
      return true;
    }

    if (distance <= 1) return false;

    // a start in a wall still steps to its neighbors, and a forced end is entered from one
    const starts = this.regionsAt(startX, startY, true);
    const ends = this.regionsAt(endX, endY, forceEndWalkable);
    return !starts.some((region) => ends.includes(region));
  }

  private regionsAt(x: number, y: number, viaNeighbors: boolean): number[] {
    this.regions ??= this.buildRegions();
    if (this.isWalkableAt(x, y)) return [this.regions[y * this.width + x]!];
    if (!viaNeighbors) return [];

    const found: number[] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!this.isWalkableAt(x + dx, y + dy)) continue;
        found.push(this.regions[(y + dy) * this.width + x + dx]!);
      }
    }

    return found;
  }

  // labels 8-connected walkable areas, the most any diagonal movement mode can reach
  private buildRegions(): Int32Array {
    const regions = new Int32Array(this.width * this.height);
    let label = 0;

    for (let i = 0; i < regions.length; i++) {
      const x = i % this.width;
      if (regions[i] !== 0 || !this.isWalkableAt(x, (i - x) / this.width)) {
        continue;
      }

      this.floodRegion(regions, i, ++label);
    }

    return regions;
  }

  private floodRegion(regions: Int32Array, from: number, label: number) {
    regions[from] = label;
    const stack = [from];

    while (stack.length > 0) {
      const current = stack.pop()!;
      const cx = current % this.width;
      const cy = (current - cx) / this.width;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const next = (cy + dy) * this.width + cx + dx;
          if (!this.isWalkableAt(cx + dx, cy + dy) || regions[next] !== 0) {
            continue;
          }

          regions[next] = label;
          stack.push(next);
        }
      }
    }
  }

  private resetTouched() {
    for (const node of this.touched) {
      node.opened = undefined;
      node.closed = undefined;
      node.parent = undefined;
      node.g = undefined;
      node.h = undefined;
      node.f = undefined;
    }

    this.touched.length = 0;
  }
}
