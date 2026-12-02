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
    const endWasWalkable = endNode.walkable;
    if (forceEndWalkable) endNode.walkable = true;

    this.touched.push(this.getNodeAt(startX, startY));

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
