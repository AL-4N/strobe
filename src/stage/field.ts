import * as THREE from 'three';
import { block, Sheet } from './parts.ts';
import { INK, paint } from './props.ts';

/**
 * A board with a magnetic field through it. Crosses point away from you and dots
 * point at you, the way textbooks draw them. Stronger fields get bigger, darker marks.
 */
export class FieldBoard {
  readonly group = new THREE.Group();
  private readonly sheet: Sheet;
  private readonly columns: number;
  private readonly rows: number;

  constructor(width: number, height: number, x: number, y: number, z = -0.5) {
    this.sheet = new Sheet(width, height);
    this.sheet.mesh.position.set(x, y, z + 0.06);
    this.columns = Math.round(width / 0.62);
    this.rows = Math.round(height / 0.62);
    this.group.add(block(width + 0.16, height + 0.16, 0.1, paint(INK), x, y, z), this.sheet.mesh);
  }

  /** `strength` runs from -1 (at you) to 1 (away from you). */
  show(strength: number) {
    this.sheet.draw(strength.toFixed(3), (pen, w, h) => {
      pen.fillStyle = '#efe6ff';
      pen.fillRect(0, 0, w, h);
      if (Math.abs(strength) < 0.005) return;
      const size = 4 + Math.abs(strength) * 11;
      pen.strokeStyle = pen.fillStyle = '#5b3fc4';
      pen.lineWidth = 3;
      pen.lineCap = 'round';
      pen.globalAlpha = 0.3 + Math.abs(strength) * 0.6;
      for (let i = 0; i < this.columns; i++) {
        for (let j = 0; j < this.rows; j++) {
          const [x, y] = [((i + 0.5) / this.columns) * w, ((j + 0.5) / this.rows) * h];
          pen.beginPath();
          if (strength < 0) {
            pen.arc(x, y, size * 0.7, 0, Math.PI * 2);
            pen.fill();
          } else {
            pen.moveTo(x - size, y - size);
            pen.lineTo(x + size, y + size);
            pen.moveTo(x + size, y - size);
            pen.lineTo(x - size, y + size);
            pen.stroke();
          }
        }
      }
    });
  }
}
