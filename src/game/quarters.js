// The peths and other quarters that say something when the car comes in (#123): areas/<id>/quarters.json, which comes to the game with the list of areas.
export class Quarters {
  constructor(areas) {
    this.all = areas.flatMap((a) => a.quarters ?? []);
    this.streets = new Map(areas.flatMap((a) => a.streets ?? []).map((s) => [s.road, s]));
    this.said = new Set();
  }
  // the quarter that the car has just come into, once in a drive, or null
  enter(x, z) {
    for (const q of this.all)
      if (!this.said.has(q.id) && Math.hypot(x - q.x, z - q.z) < q.r) {
        this.said.add(q.id);
        return q;
      }
    return null;
  }
  // the same for a famous street, by its English name
  street(name) {
    const s = this.streets.get(name);
    if (!s || this.said.has(s.road)) return null;
    this.said.add(s.road);
    return s;
  }
  again() {
    this.said.clear();
  }
}
