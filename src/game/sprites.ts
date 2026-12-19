import { PALETTE, getStreakTier } from './constants';
import { CloneEntity, Enemy, Player } from './types';

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

// Hand-crafted detailed top-down sprite renderer for Embervale.
// Uses layered ink outlines, specular highlights, animated clothing, armor plates,
// tassels, and expressive weapon poses synced directly to gameplay states.

export function drawDetailedPlayer(
  ctx: CanvasRenderingContext2D,
  p: Player,
  clock: number,
  combo: number
) {
  ctx.save();

  const tier = getStreakTier(combo);
  const speed = Math.hypot(p.vx, p.vy);
  const moving = speed > 28;
  const breath = Math.sin(clock * 3.1) * 0.9;
  const bob = moving ? Math.sin(p.walkCycle * 2.2) * 2.1 : breath * 0.5;
  const stepSwing = moving ? Math.sin(p.walkCycle * 2.2) * 6 : 0;

  // 1. Blink gently during damage invulnerability
  if (p.invulnTimer > 0 && p.dashTimer <= 0 && p.spinTimer <= 0 && Math.floor(clock * 18) % 2 === 0) {
    ctx.globalAlpha = 0.62;
  }

  // 2. Attack Streak ground aura beneath feet (grows more radiant as rank climbs!)
  if (tier.visualTier >= 1) {
    ctx.save();
    ctx.translate(p.x, p.y + 4);
    const auraR = 26 + tier.visualTier * 6 + Math.sin(clock * 7) * 2.5;
    const auraGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, auraR + 10);
    auraGrad.addColorStop(0, `${tier.color}42`);
    auraGrad.addColorStop(0.65, `${tier.color}1e`);
    auraGrad.addColorStop(1, `${tier.color}00`);
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, auraR + 10, 0, Math.PI * 2);
    ctx.fill();

    // Rotating painted ink rune ring for B / A / S / SS streaks
    ctx.strokeStyle = tier.color;
    ctx.globalAlpha = 0.35 + tier.visualTier * 0.14;
    ctx.lineWidth = 1.6;
    ctx.setLineDash(tier.visualTier >= 3 ? [10, 5] : [6, 7]);
    ctx.rotate(clock * (1.2 + tier.visualTier * 0.5));
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 3. Soft directional contact shadow (matches top-left golden-hour sun)
  ctx.fillStyle = 'rgba(28, 22, 18, 0.36)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 15, 20, 9.5, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // 4. Multi-segment Verlet flowing vermilion silk scarf with gold trim
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Outer dark ink edge
  for (let i = 0; i < p.scarf.length - 1; i++) {
    ctx.strokeStyle = 'rgba(34, 18, 16, 0.65)';
    ctx.lineWidth = 11.5 - i * 1.1;
    ctx.beginPath();
    ctx.moveTo(p.scarf[i].x, p.scarf[i].y);
    ctx.lineTo(p.scarf[i + 1].x, p.scarf[i + 1].y);
    ctx.stroke();
  }
  // Vermilion silk body
  for (let i = 0; i < p.scarf.length - 1; i++) {
    ctx.strokeStyle = i === p.scarf.length - 2 ? '#e98a3b' : PALETTE.vermilion;
    ctx.lineWidth = 9 - i * 1.05;
    ctx.beginPath();
    ctx.moveTo(p.scarf[i].x, p.scarf[i].y);
    ctx.lineTo(p.scarf[i + 1].x, p.scarf[i + 1].y);
    ctx.stroke();
  }
  // Inner gold stitched thread highlight
  ctx.strokeStyle = tier.visualTier >= 2 ? '#fff0a6' : 'rgba(242, 183, 73, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  p.scarf.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.stroke();
  ctx.restore();

  // Local body transform
  const bodyAngle = p.spinTimer > 0 ? p.aimAngle + p.spinAngleOffset : p.aimAngle;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  const flash = p.hitFlash > 0.2;

  // 5. Stepping sandals & layered hakama pleats under robe
  ctx.save();
  ctx.rotate(bodyAngle);
  // Left & right straw sandals (zori)
  ctx.fillStyle = '#332920';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(stepSwing, -8.5, 5.5, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(-stepSwing, 8.5, 5.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Back lacquered scabbard (saya) angled across shoulders with tassel
  ctx.save();
  ctx.translate(-9, -4);
  ctx.rotate(-0.48);
  ctx.fillStyle = '#2c1e1d';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.fillRect(-16, -2.8, 30, 5.6);
  ctx.strokeRect(-16, -2.8, 30, 5.6);
  // Brass kojiri tip cap
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(-16, -2.8, 4.5, 5.6);
  ctx.fillRect(9, -2.8, 4, 5.6);
  // Crimson sageo cord tassel
  ctx.strokeStyle = PALETTE.vermilion;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, 3);
  ctx.quadraticCurveTo(2 + Math.sin(clock * 8) * 3, 10, -2 + Math.sin(clock * 9) * 4, 13);
  ctx.stroke();
  ctx.restore();

  // 6. Layered pleated hakama lower skirt
  ctx.fillStyle = flash ? '#fff6e8' : '#1f2836';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 16, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 7. Indigo Haori coat / flowing kimono sleeves with ivory crest trim
  const robeGrad = ctx.createLinearGradient(-12, -14, 14, 14);
  robeGrad.addColorStop(0, flash ? '#ffffff' : '#324259');
  robeGrad.addColorStop(0.55, flash ? '#fff5e0' : '#242f40');
  robeGrad.addColorStop(1, flash ? '#fff5e0' : '#19212e');
  ctx.fillStyle = robeGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14.5, 16.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ivory collar & wave-trim border along coat front
  ctx.strokeStyle = PALETTE.ivory;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 12.2, -1.25, 1.25);
  ctx.stroke();

  // Knotted Obi waist sash with crimson accent
  ctx.fillStyle = '#e8dfd0';
  ctx.strokeStyle = '#3a3028';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-13.5, -5.5, 6, 11);
  ctx.strokeRect(-13.5, -5.5, 6, 11);

  // Lacquered left & right armored shoulder plates (sode)
  const drawSode = (sy: number, rot: number) => {
    ctx.save();
    ctx.translate(-2, sy);
    ctx.rotate(rot);
    ctx.fillStyle = flash ? '#fff8eb' : '#8e2d24';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-8, -4.5, 14, 9, 3);
    ctx.fill();
    ctx.stroke();
    // Gold lacing stripes & sunlit specular bevel
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(-4, 4);
    ctx.moveTo(1, -4);
    ctx.lineTo(1, 4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 240, 198, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6, -3.2);
    ctx.lineTo(4, -3.2);
    ctx.stroke();
    ctx.restore();
  };
  // Wind-rippling haori tail panels fluttering behind the hero
  const tailWave = Math.sin(clock * 8.5 + p.walkCycle) * 3.5;
  ctx.save();
  ctx.fillStyle = flash ? '#fff8eb' : '#1e2c3d';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, -9);
  ctx.quadraticCurveTo(-18, -11 + tailWave * 0.4, -24, -6 + tailWave);
  ctx.lineTo(-19, 0);
  ctx.lineTo(-24, 6 - tailWave * 0.8);
  ctx.quadraticCurveTo(-18, 11 - tailWave * 0.4, -8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-21.5, -5.5 + tailWave * 0.8);
  ctx.lineTo(-17.5, 0);
  ctx.lineTo(-21.5, 5.5 - tailWave * 0.7);
  ctx.stroke();
  ctx.restore();
  drawSode(-13.5, -0.25);
  drawSode(13.5, 0.25);

  // 8. Articulated forearm + hand + Detailed Curved Katana synced to attack pose!
  let swordRot = 0.22;
  let swordExtend = 0;
  if (p.weaponKind === 'thrust' && p.thrustTimer > 0) {
    swordRot = 0;
    swordExtend = 22;
  } else if (p.weaponKind === 'spin' && p.spinTimer > 0) {
    swordRot = 0.1;
    swordExtend = 10;
  } else if (p.weaponKind === 'slash' && p.weaponSwingTimer > 0) {
    const t = clamp(1 - p.weaponSwingTimer / Math.max(0.01, p.weaponSwingDuration), 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    swordRot = p.weaponSwingDir * (-1.55 + eased * 3.15);
    swordExtend = Math.sin(t * Math.PI) * 9;
  } else {
    swordRot = 0.42 + Math.sin(clock * 3.1) * 0.04;
  }

  ctx.save();
  ctx.rotate(swordRot);
  // Armored right forearm & glove gripping hilt
  ctx.fillStyle = '#2a3342';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(4, 6.5, 13, 6.5, 3);
  ctx.fill();
  ctx.stroke();

  // Katana hilt (tsuka) with diamond wrap pattern
  ctx.translate(14 + swordExtend, 9.5);
  ctx.fillStyle = '#331d1b';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.fillRect(-6, -2.5, 11, 5);
  ctx.strokeRect(-6, -2.5, 11, 5);
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillRect(-4, -1, 2, 2);
  ctx.fillRect(0, -1, 2, 2);

  // Ornate brass handguard (tsuba)
  ctx.fillStyle = PALETTE.brassLight;
  ctx.strokeStyle = '#3a2b14';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(5.5, 0, 2.2, 5.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Razor-curved forged steel blade with hamon edge sheen
  const bladeLen = p.weaponKind === 'thrust' && p.thrustTimer > 0 ? 44 : 36;
  ctx.fillStyle = tier.visualTier >= 2 ? '#fff4d4' : '#e6eaee';
  ctx.strokeStyle = '#1f2326';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(7, -2.3);
  ctx.quadraticCurveTo(bladeLen * 0.6, -3.5, bladeLen, -0.4);
  ctx.lineTo(bladeLen - 3, 2.2);
  ctx.quadraticCurveTo(bladeLen * 0.55, 1.4, 7, 2.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Specular steel ridge & glowing edge at high attack streak!
  ctx.strokeStyle = tier.visualTier >= 1 ? tier.color : '#ffffff';
  ctx.lineWidth = tier.visualTier >= 2 ? 2.1 : 1.1;
  ctx.beginPath();
  ctx.moveTo(9, 1.2);
  ctx.quadraticCurveTo(bladeLen * 0.58, 0.5, bladeLen - 2, 0.2);
  ctx.stroke();
  // Soft luminous blade trail halo during combos & high streak
  if (tier.visualTier >= 2 || p.weaponSwingTimer > 0) {
    ctx.strokeStyle = tier.visualTier >= 2 ? `${tier.color}88` : 'rgba(255, 232, 168, 0.45)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(bladeLen + 1, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Opposite balancing forearm bracer
  ctx.fillStyle = '#2a3342';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(2, -13, 11, 5.5, 2.6);
  ctx.fill();
  ctx.stroke();

  ctx.restore(); // end bodyAngle rotation

  // 9. Iconic hand-woven conical straw hat (Kasa) — ultra-detailed top silhouette!
  const hatX = 0;
  const hatY = -2;
  const hatR = 16.5;

  // Inner under-brim shadow ring
  ctx.fillStyle = 'rgba(28, 20, 14, 0.35)';
  ctx.beginPath();
  ctx.arc(hatX + 1.5, hatY + 2.5, hatR + 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Rich sunlit bamboo gradient across cone slope
  const hatGrad = ctx.createRadialGradient(hatX - 5, hatY - 6, 1.5, hatX, hatY, hatR);
  hatGrad.addColorStop(0, '#fae9be');
  hatGrad.addColorStop(0.45, '#e2c282');
  hatGrad.addColorStop(0.82, '#b99354');
  hatGrad.addColorStop(1, '#7e6032');
  ctx.fillStyle = flash ? '#ffffff' : hatGrad;
  ctx.strokeStyle = '#3f2e19';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(hatX, hatY, hatR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Concentric woven bamboo rings
  ctx.strokeStyle = 'rgba(92, 66, 32, 0.32)';
  ctx.lineWidth = 1;
  [hatR * 0.36, hatR * 0.62, hatR * 0.84].forEach((r) => {
    ctx.beginPath();
    ctx.arc(hatX, hatY, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 16 fine radial split-bamboo weaving ribs
  ctx.strokeStyle = 'rgba(72, 50, 24, 0.36)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 + bodyAngle * 0.12;
    ctx.beginPath();
    ctx.moveTo(hatX + Math.cos(a) * 3.5, hatY + Math.sin(a) * 3.5);
    ctx.lineTo(hatX + Math.cos(a) * (hatR - 0.8), hatY + Math.sin(a) * (hatR - 0.8));
    ctx.stroke();
  }

  // Sunlit specular crescent & braided golden edge trim on hat rim
  ctx.strokeStyle = 'rgba(255, 236, 172, 0.72)';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(hatX, hatY, hatR - 1.6, Math.PI * 0.78, Math.PI * 1.72);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(218, 170, 74, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(hatX, hatY, hatR + 0.3, 0, Math.PI * 2);
  ctx.stroke();

  // Sculpted lacquered crown cap with brass ring & vermilion jewel
  ctx.fillStyle = PALETTE.brass;
  ctx.strokeStyle = '#3c2a12';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(hatX, hatY, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  ctx.arc(hatX, hatY, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Floating subtle crimson-gold sparks during Whirlwind Spin
  if (p.spinTimer > 0) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, 32, p.spinAngleOffset, p.spinAngleOffset + 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 32, p.spinAngleOffset + Math.PI, p.spinAngleOffset + Math.PI + 2.2);
    ctx.stroke();
  }

  ctx.restore(); // end translate
  ctx.restore();
}

export function drawDetailedEnemy(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  clock: number
) {
  ctx.save();
  const scaleIn = 1 - e.spawnAnim * 0.55;
  const flash = e.hitFlash > 0.15;
  const moving = Math.hypot(e.vx, e.vy) > 25;
  const sway = Math.sin(e.animPhase * 1.5) * 2;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(26, 20, 16, 0.34)';
  ctx.beginPath();
  ctx.ellipse(e.x + 3, e.y + e.radius * 0.78, e.radius * 1.12, e.radius * 0.5, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Subtle tactical brain indicator ring beneath bot feet so each AI persona is readable
  const brainColors: Record<Enemy['brain'], string> = {
    duelist: '#f5be4f',
    flanker: '#61d2ff',
    ambusher: '#c78dff',
    tactician: '#7ef7ff',
    berserker: '#ff5d47',
    protector: '#4de8a4',
  };
  const bColor = brainColors[e.brain];
  ctx.save();
  ctx.strokeStyle = bColor;
  ctx.globalAlpha = e.dodgeTimer > 0 ? 0.85 : e.enraged ? 0.78 : 0.34;
  ctx.lineWidth = e.dodgeTimer > 0 || e.enraged ? 2.4 : 1.4;
  if (e.brain === 'tactician' || e.brain === 'flanker') {
    ctx.setLineDash([5, 4]);
  }
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + e.radius * 0.55, e.radius * 1.18, e.radius * 0.56, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Berserker enraged pulse aura
  if (e.enraged) {
    ctx.save();
    const pulse = 0.25 + 0.14 * Math.sin(clock * 14 + e.id);
    const rg = ctx.createRadialGradient(e.x, e.y, e.radius * 0.3, e.x, e.y, e.radius * 1.85);
    rg.addColorStop(0, `rgba(255, 72, 48, ${pulse})`);
    rg.addColorStop(1, 'rgba(255, 72, 48, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * 1.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.translate(e.x, e.y);
  ctx.scale(scaleIn, scaleIn);

  if (e.kind === 'raider') {
    ctx.save();
    ctx.rotate(e.angle);

    // Trailing tattered indigo scarf ribbons
    ctx.fillStyle = flash ? '#fff6e8' : '#263047';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.4;
    const rib = Math.sin(clock * 11 + e.id) * 4;
    ctx.beginPath();
    ctx.moveTo(-6, -7);
    ctx.quadraticCurveTo(-18, -10 + rib, -25, -4 + rib * 1.2);
    ctx.lineTo(-19, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 7);
    ctx.quadraticCurveTo(-18, 9 - rib, -24, 5 - rib);
    ctx.lineTo(-17, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stepping boots
    if (moving) {
      ctx.fillStyle = '#201e1c';
      ctx.beginPath();
      ctx.ellipse(sway * 1.6, -7, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(-sway * 1.6, 7, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered indigo stealth tunic & bronze shoulder wraps
    const bodyGrad = ctx.createRadialGradient(-3, -4, 2, 0, 0, e.radius + 2);
    bodyGrad.addColorStop(0, flash ? '#ffffff' : '#4a5b82');
    bodyGrad.addColorStop(0.7, flash ? '#fff3e0' : '#2f3c56');
    bodyGrad.addColorStop(1, flash ? '#fff3e0' : '#1e2738');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius, e.radius * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crossed crimson leather chest straps
    ctx.strokeStyle = '#9c2d39';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.lineTo(7, 7);
    ctx.moveTo(-9, 8);
    ctx.lineTo(7, -7);
    ctx.stroke();

    // Dual curved kodachi short blades (pull back in windup, thrust forward on lunge!)
    const bladePull = e.state === 'windup' ? -7 : e.state === 'attack' ? 9 : 0;
    const drawDagger = (side: number) => {
      ctx.save();
      ctx.translate(4 + bladePull, side * 12);
      ctx.rotate(side * (e.state === 'windup' ? 0.55 : -0.18));
      // Brass hilt
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(-4, -2, 6, 4);
      // Curved steel blade
      ctx.fillStyle = '#dde2e6';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(2, -2);
      ctx.quadraticCurveTo(14, -2.5 * side, 20, 0.5 * side);
      ctx.lineTo(14, 2);
      ctx.lineTo(2, 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawDagger(1);
    drawDagger(-1);

    // Sculpted ivory spirit moth/fox mask with curved ears
    ctx.fillStyle = flash ? '#ffffff' : '#ede4d2';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(1, -9);
    ctx.lineTo(13, -5);
    ctx.lineTo(14, 0);
    ctx.lineTo(13, 5);
    ctx.lineTo(1, 9);
    ctx.quadraticCurveTo(-2, 0, 1, -9);
    ctx.fill();
    ctx.stroke();

    // Horned mask ear tips
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-6, -15);
    ctx.lineTo(4, -9);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(-6, 15);
    ctx.lineTo(4, 9);
    ctx.fill();
    ctx.stroke();

    // Painted crimson mask crest & blazing eye slits
    ctx.fillStyle = e.state === 'windup' ? '#ff2a2a' : PALETTE.vermilion;
    ctx.fillRect(6, -5.5, 4.5, 2.5);
    ctx.fillRect(6, 3, 4.5, 2.5);
    ctx.fillStyle = '#a62c2b';
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(8, -2);
    ctx.lineTo(11, 0);
    ctx.lineTo(8, 2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  } else if (e.kind === 'archer') {
    ctx.save();
    ctx.rotate(e.angle);

    // Back quiver packed with feathered arrows
    ctx.save();
    ctx.translate(-11, -5);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#5c3c24';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.fillRect(-5, -6, 10, 12);
    ctx.strokeRect(-5, -6, 10, 12);
    // Feathered fletchings
    ctx.fillStyle = '#f2e8d2';
    for (let i = -3; i <= 3; i += 3) {
      ctx.beginPath();
      ctx.arc(i, -6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Deep moss-olive cloak & layered shoulder capelet
    const cloakGrad = ctx.createRadialGradient(-4, -3, 2, 0, 0, e.radius + 2);
    cloakGrad.addColorStop(0, flash ? '#ffffff' : '#637a60');
    cloakGrad.addColorStop(0.7, flash ? '#fff3e0' : '#405041');
    cloakGrad.addColorStop(1, flash ? '#fff3e0' : '#263127');
    ctx.fillStyle = cloakGrad;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius, e.radius * 1.02, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hood peak + stitched golden edge
    ctx.fillStyle = flash ? '#ffffff' : '#354336';
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.quadraticCurveTo(6, -13, 12, 0);
    ctx.quadraticCurveTo(6, 13, -12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d99b26';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(1, 0, 9.5, -1.05, 1.05);
    ctx.stroke();

    // Amber masked face tucked inside hood
    ctx.fillStyle = flash ? '#ffffff' : '#d99b26';
    ctx.beginPath();
    ctx.arc(6.5, 0, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Tall curved lacquered Yumi Bow & animated taut string draw!
    const drawAmt =
      e.state === 'windup'
        ? clamp(1 - e.stateTimer / Math.max(0.01, e.windupDuration), 0, 1) * 14
        : 0;
    const bowX = 11;
    // Bowstring
    ctx.strokeStyle = '#f2e8d2';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bowX + 3, -17);
    ctx.lineTo(bowX + 3 - drawAmt, 0);
    ctx.lineTo(bowX + 3, 17);
    ctx.stroke();
    // Bow limb
    ctx.strokeStyle = '#6c3c22';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(bowX + 3, -17);
    ctx.quadraticCurveTo(bowX + 14, -8, bowX + 12, 0);
    ctx.quadraticCurveTo(bowX + 14, 8, bowX + 3, 17);
    ctx.stroke();
    // Gold limb wraps
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bowX + 9, -8);
    ctx.lineTo(bowX + 13, -7);
    ctx.moveTo(bowX + 9, 8);
    ctx.lineTo(bowX + 13, 7);
    ctx.stroke();

    // Nocked glowing arrow tip during windup!
    if (e.state === 'windup') {
      ctx.strokeStyle = '#d9b574';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bowX + 3 - drawAmt, 0);
      ctx.lineTo(bowX + 19 - drawAmt * 0.35, 0);
      ctx.stroke();
      const tipGlow = ctx.createRadialGradient(bowX + 19 - drawAmt * 0.35, 0, 1, bowX + 19 - drawAmt * 0.35, 0, 10);
      tipGlow.addColorStop(0, '#fff4b8');
      tipGlow.addColorStop(1, 'rgba(245, 176, 65, 0)');
      ctx.fillStyle = tipGlow;
      ctx.beginPath();
      ctx.arc(bowX + 19 - drawAmt * 0.35, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  } else if (e.kind === 'brute') {
    ctx.save();
    ctx.rotate(e.angle);

    // Flowing tattered crimson war sash fluttering behind armor
    const wave = Math.sin(clock * 8 + e.id) * 4;
    ctx.fillStyle = '#7b222c';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, -11);
    ctx.quadraticCurveTo(-30, -14 + wave, -36, -6 + wave);
    ctx.lineTo(-30, 8 - wave * 0.5);
    ctx.lineTo(-16, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Broad armored torso & riveted chest harness
    const armorGrad = ctx.createRadialGradient(-5, -5, 4, 0, 0, e.radius + 2);
    armorGrad.addColorStop(0, flash ? '#ffffff' : '#6c4d43');
    armorGrad.addColorStop(0.65, flash ? '#fff3e0' : '#4a332e');
    armorGrad.addColorStop(1, flash ? '#fff3e0' : '#2b1e1b');
    ctx.fillStyle = armorGrad;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Heavy hemp shimenawa rope band across waist
    ctx.strokeStyle = '#c8aa74';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-2, 0, e.radius - 3, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();

    // Tiered overlapping lacquered bronze pauldrons (double plates)
    const drawPauldron = (sy: number) => {
      ctx.save();
      ctx.translate(-3, sy);
      ctx.fillStyle = flash ? '#ffffff' : '#9d6844';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -9, 24, 18, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c28b48';
      ctx.fillRect(-10, -6, 16, 4);
      // Brass rivets
      ctx.fillStyle = '#f2d388';
      [-6, 0, 6].forEach((rx) => {
        ctx.beginPath();
        ctx.arc(rx, 4, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    };
    drawPauldron(-18);
    drawPauldron(18);

    // Heavy studded iron kanabo / bronze war mallet (raises visibly during windup!)
    const windupRaise =
      e.state === 'windup'
        ? -0.85 * clamp(1 - e.stateTimer / Math.max(0.01, e.windupDuration), 0, 1)
        : e.state === 'recover'
        ? 0.5
        : 0;
    ctx.save();
    ctx.rotate(windupRaise);
    // Thick wooden shaft
    ctx.fillStyle = '#5c3621';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.fillRect(6, 12, 26, 6);
    ctx.strokeRect(6, 12, 26, 6);
    // Banded bronze bell mallet head
    ctx.fillStyle = flash ? '#fff6e8' : '#b88b3a';
    ctx.beginPath();
    ctx.roundRect(24, 6, 18, 19, 4);
    ctx.fill();
    ctx.stroke();
    // Glowing forge studs
    ctx.fillStyle = e.state === 'windup' ? '#ff9d42' : '#4a332e';
    [29, 37].forEach((sx) => {
      [11, 20].forEach((sy) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    ctx.restore();

    // Heavy iron-bell dome helmet & fierce tusked menpo mask
    ctx.fillStyle = flash ? '#ffffff' : '#2d2624';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(3, 0, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Gold bell rim ring
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(3, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    // Ivory tusks jutting forward
    ctx.fillStyle = '#f2e8d2';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(14, -7);
    ctx.lineTo(22, -4);
    ctx.lineTo(15, -2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, 7);
    ctx.lineTo(22, 4);
    ctx.lineTo(15, 2);
    ctx.fill();
    ctx.stroke();
    // Glowing visor slit
    ctx.fillStyle = e.state === 'windup' ? '#ff4a2e' : '#f29e38';
    ctx.fillRect(10, -5, 4, 3);
    ctx.fillRect(10, 2, 4, 3);

    ctx.restore();
  } else if (e.kind === 'wisp') {
    const hover = Math.sin(e.animPhase * 1.1) * 5;
    ctx.translate(0, hover);

    // Outer warm atmospheric lantern halo
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
    glow.addColorStop(0, 'rgba(255, 198, 92, 0.65)');
    glow.addColorStop(0.5, 'rgba(232, 95, 42, 0.25)');
    glow.addColorStop(1, 'rgba(232, 95, 42, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();

    // Swinging silk prayer talisman (ofuda) underneath
    const swing = Math.sin(clock * 6 + e.id) * 0.22;
    ctx.save();
    ctx.translate(0, 14);
    ctx.rotate(swing);
    ctx.fillStyle = '#f2e8d2';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.2;
    ctx.fillRect(-3.5, 0, 7, 13);
    ctx.strokeRect(-3.5, 0, 7, 13);
    ctx.fillStyle = '#c94c38';
    ctx.fillRect(-1.5, 3, 3, 7);
    ctx.restore();

    // Orbiting spirit ember sparks & rotating gold rune circle
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 218, 128, 0.42)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 5]);
    ctx.rotate(clock * 1.8);
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    for (let k = 0; k < 3; k++) {
      const a = clock * 3.4 + (k * Math.PI * 2) / 3;
      ctx.fillStyle = '#ffe59c';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 23, Math.sin(a) * 14, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ornate hexagonal glowing paper shrine lantern
    ctx.fillStyle = flash ? '#ffffff' : '#d65532';
    ctx.strokeStyle = '#2d1c16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const px = Math.cos(a) * 15;
      const py = Math.sin(a) * 15;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vertical dark lacquer wood lattice ribs
    ctx.strokeStyle = '#2d1c16';
    ctx.lineWidth = 1.5;
    [-7, 0, 7].forEach((rx) => {
      ctx.beginPath();
      ctx.moveTo(rx, -13);
      ctx.quadraticCurveTo(rx * 1.25, 0, rx, 13);
      ctx.stroke();
    });

    // Flickering inner candle core
    const flicker = 6 + Math.sin(clock * 14 + e.id) * 1.6;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, 0, flicker, 0, Math.PI * 2);
    ctx.fill();

    // Brass scalloped top & bottom lantern caps
    ctx.fillStyle = PALETTE.brass;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -14, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassLight;
    ctx.beginPath();
    ctx.arc(0, -15, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'warden') {
    // MONUMENTAL BOSS: Crimson Shrine Warden (Grand Shogun)
    ctx.save();
    ctx.rotate(e.angle);

    // Rotating golden-crimson battle aura during windup
    if (e.state === 'windup') {
      ctx.save();
      ctx.rotate(clock * 3.5);
      ctx.strokeStyle = 'rgba(255, 198, 92, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Sweeping billowing crimson jinbaori war cape behind shoulders
    const capeWave = Math.sin(clock * 6.5) * 6;
    ctx.fillStyle = flash ? '#fff6e8' : '#6e1922';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -26);
    ctx.quadraticCurveTo(-40, -34 + capeWave, -50, -18 + capeWave * 1.1);
    ctx.lineTo(-42, 0);
    ctx.lineTo(-50, 18 - capeWave);
    ctx.quadraticCurveTo(-40, 34 - capeWave, -14, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin towering back war banners (sashimono) bearing gold crests
    const drawBanner = (sy: number) => {
      ctx.save();
      ctx.translate(-22, sy);
      ctx.rotate(Math.sin(clock * 5 + sy) * 0.12);
      ctx.fillStyle = '#9c2d39';
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-4, -10, 12, 20);
      ctx.strokeRect(-4, -10, 12, 20);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(2, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawBanner(-22);
    drawBanner(22);

    // Massive armored mantle
    const bossGrad = ctx.createRadialGradient(-8, -8, 6, 0, 0, e.radius + 2);
    bossGrad.addColorStop(0, flash ? '#ffffff' : '#a82c38');
    bossGrad.addColorStop(0.6, flash ? '#fff4e0' : '#731e26');
    bossGrad.addColorStop(1, flash ? '#fff4e0' : '#3d1015');
    ctx.fillStyle = bossGrad;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Triple-tiered lacquered gold-laced o-yoroi pauldrons
    const drawGrandPauldron = (sy: number) => {
      ctx.save();
      ctx.translate(-4, sy);
      for (let t = 0; t < 2; t++) {
        ctx.fillStyle = flash ? '#ffffff' : t === 0 ? '#9c2d39' : '#6f1b24';
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-20 + t * 3, -12 + t * 2, 34 - t * 6, 24 - t * 4, 7);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };
    drawGrandPauldron(-27);
    drawGrandPauldron(27);

    // Massive ornate Naginata Polearm with silk tassel & razor curve
    const bossSwing = e.state === 'windup' ? -0.42 : e.state === 'attack' ? 0.1 : 0.18;
    ctx.save();
    ctx.rotate(bossSwing);
    // Long crimson lacquered shaft
    ctx.fillStyle = '#5c1e1c';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.fillRect(-10, 16, 56, 6.5);
    ctx.strokeRect(-10, 16, 56, 6.5);
    // Gold collar & swaying silk tassel
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(42, 15, 6, 8.5);
    ctx.strokeStyle = PALETTE.vermilion;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(45, 24);
    ctx.quadraticCurveTo(42, 32, 36 + Math.sin(clock * 10) * 3, 35);
    ctx.stroke();
    // Long gleaming curved steel naginata blade
    ctx.fillStyle = '#f0f2f4';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 16);
    ctx.quadraticCurveTo(68, 12, 82, 18);
    ctx.lineTo(74, 24);
    ctx.quadraticCurveTo(62, 22, 48, 22.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Grand riveted Kabuto helmet with layered shikoro neck guard
    ctx.fillStyle = flash ? '#ffffff' : '#262020';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(3, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(3, 0, 17, 0, Math.PI * 2);
    ctx.stroke();

    // Towering golden crescent Kuwagata horns + central sun crest
    ctx.fillStyle = PALETTE.gold;
    ctx.strokeStyle = '#3c2910';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(12, 0, 18, -1.25, 1.25);
    ctx.arc(9, 0, 14, 1.2, -1.2, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center sun medallion on helmet brow
    ctx.fillStyle = '#fff3b8';
    ctx.beginPath();
    ctx.arc(19, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Towering back war-banners & flickering crimson flame plumes on Warden
    for (const side of [-1, 1]) {
      const swayB = Math.sin(clock * 5.2 + side) * 4;
      ctx.save();
      ctx.fillStyle = '#7c1c1e';
      ctx.strokeStyle = '#f2b749';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-16, side * 14);
      ctx.lineTo(-34, side * 22 + swayB);
      ctx.lineTo(-28, side * 11 + swayB * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Shoulder flame plume
      const fl = 0.8 + Math.sin(clock * 14 + side * 2) * 0.25;
      const fg = ctx.createRadialGradient(-4, side * 22, 1, -4, side * 22, 13 * fl);
      fg.addColorStop(0, '#fff2b2');
      fg.addColorStop(0.5, '#ff6e2a');
      fg.addColorStop(1, 'rgba(255, 60, 20, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(-4, side * 22, 13 * fl, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Glowing fierce visor eyes
    ctx.fillStyle = e.state === 'stagger' ? '#8c8c8c' : '#ff3d2e';
    ctx.fillRect(14, -7, 5, 3.2);
    ctx.fillRect(14, 3.8, 5, 3.2);

    ctx.restore();
  }

  ctx.restore();

  // Crisp orbiting stagger halo above staggered foes
  if (e.state === 'stagger') {
    ctx.save();
    const sx = e.x;
    const sy = e.y - e.radius - 14;
    for (let k = 0; k < 3; k++) {
      const a = clock * 6.5 + (k * Math.PI * 2) / 3;
      ctx.fillStyle = PALETTE.creamGlow;
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 13, sy + Math.sin(a) * 4.5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Translucent tactical guard armor ring when e.armorHp > 0
  if (e.armorHp > 0) {
    ctx.save();
    const pulse = 0.75 + 0.2 * Math.sin(clock * 7 + e.id);
    ctx.strokeStyle = `rgba(126, 247, 255, ${0.72 * pulse})`;
    ctx.fillStyle = `rgba(100, 224, 255, ${0.09 * pulse})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Minimal diegetic HP & armor bar on damaged or armored non-boss enemies
  if (e.kind !== 'warden' && (e.hp < e.maxHp || e.armorHp > 0)) {
    const bw = Math.max(28, e.radius * 1.9);
    const bh = 4.5;
    const bx = e.x - bw / 2;
    const by = e.y - e.radius - 12;
    ctx.fillStyle = 'rgba(24, 20, 16, 0.78)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
    if (e.armorHp > 0 && e.maxArmorHp > 0) {
      ctx.fillStyle = '#7ef7ff';
      ctx.fillRect(bx, by - 3.5, bw * clamp(e.armorHp / e.maxArmorHp, 0, 1), 2.5);
    }
  }
}

export function drawDetailedClone(
  ctx: CanvasRenderingContext2D,
  c: CloneEntity,
  clock: number
) {
  ctx.save();
  const ratio = clamp(c.life / c.maxLife, 0, 1);
  const fadeOut = ratio < 0.16 ? ratio / 0.16 : 1;
  const bob = Math.sin(c.walkCycle * 2.2) * 1.8;

  const roleColors: Record<CloneEntity['role'], { ring: string; glow: string }> = {
    hunter: { ring: '#5cf0d4', glow: '63, 212, 184' },
    assassin: { ring: '#b48cff', glow: '180, 140, 255' },
    flanker: { ring: '#5cc8ff', glow: '92, 200, 255' },
    warden_slayer: { ring: '#f5be4f', glow: '245, 190, 79' },
  };
  const rc = roleColors[c.role];

  // Diegetic spirit countdown ring beneath clone feet
  ctx.save();
  ctx.translate(c.x, c.y + 4);
  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 34);
  glow.addColorStop(0, `rgba(${rc.glow}, ${0.42 * fadeOut})`);
  glow.addColorStop(0.65, `rgba(${rc.glow}, ${0.14 * fadeOut})`);
  glow.addColorStop(1, `rgba(${rc.glow}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(24, 52, 48, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = rc.ring;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
  ctx.stroke();
  ctx.restore();

  ctx.globalAlpha = 0.88 * fadeOut;

  // Ethereal role-tinted Verlet scarf
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < c.scarf.length - 1; i++) {
    ctx.strokeStyle = i === c.scarf.length - 2 ? '#f4fffd' : rc.ring;
    ctx.lineWidth = 8 - i * 0.9;
    ctx.beginPath();
    ctx.moveTo(c.scarf[i].x, c.scarf[i].y);
    ctx.lineTo(c.scarf[i + 1].x, c.scarf[i + 1].y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.rotate(c.angle);

  // Clone spirit robe & armor shoulders
  ctx.fillStyle = '#183f40';
  ctx.strokeStyle = '#7cf7df';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14.5, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#256c69';
  ctx.beginPath();
  ctx.roundRect(-9, -17, 13, 8, 3);
  ctx.roundRect(-9, 9, 13, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Animated jade spirit katana swing
  let swordRot = 0.32;
  if (c.weaponSwingTimer > 0) {
    const t = clamp(1 - c.weaponSwingTimer / Math.max(0.01, c.weaponSwingDuration), 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    swordRot = c.weaponSwingDir * (-1.5 + eased * 3.0);
  }
  ctx.save();
  ctx.rotate(swordRot);
  ctx.fillStyle = '#d6fff7';
  ctx.strokeStyle = '#1b5e57';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(14, 7.5);
  ctx.quadraticCurveTo(32, 5.5, 44, 8.5);
  ctx.lineTo(39, 11);
  ctx.quadraticCurveTo(28, 10.5, 14, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Spirit woven hat (translucent glowing jade-ivory crown)
  ctx.save();
  ctx.translate(c.x, c.y + bob - 2);
  const hatGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 16);
  hatGrad.addColorStop(0, '#e8fff9');
  hatGrad.addColorStop(0.55, '#6de5cf');
  hatGrad.addColorStop(1, '#1e6e64');
  ctx.fillStyle = hatGrad;
  ctx.strokeStyle = '#0f3632';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + clock * 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
    ctx.lineTo(Math.cos(a) * 14.5, Math.sin(a) * 14.5);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export function drawCustomReticle(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  aimAngle: number,
  clock: number,
  clicking: boolean,
  locked = false
) {
  ctx.save();
  ctx.translate(screenX, screenY);

  const pulse = clicking ? 0.82 : locked ? 1.08 + Math.sin(clock * 10) * 0.06 : 1 + Math.sin(clock * 6) * 0.05;
  ctx.scale(pulse, pulse);

  // Soft outer contrast halo so cursor pops sharply over light sandstone AND dark water
  ctx.fillStyle = locked ? 'rgba(63, 212, 184, 0.2)' : 'rgba(18, 16, 14, 0.35)';
  ctx.beginPath();
  ctx.arc(0, 0, locked ? 20 : 17, 0, Math.PI * 2);
  ctx.fill();

  // Outer thick dark ink ring
  ctx.strokeStyle = '#181512';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp luminous ivory-gold ring (turns emerald-gold when smart-locked!)
  ctx.strokeStyle = locked ? '#6ef5d8' : clicking ? '#ffe88a' : '#fff7e0';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  ctx.stroke();

  // 4 sharp high-contrast compass ticks
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + clock * (locked ? 1.8 : 0.6);
    const x1 = Math.cos(a) * 8.5;
    const y1 = Math.sin(a) * 8.5;
    const x2 = Math.cos(a) * 16.5;
    const y2 = Math.sin(a) * 16.5;
    ctx.strokeStyle = '#181512';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = locked ? '#ffe88a' : '#f2b749';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Forward directional spearhead arrow pointing along aim vector
  ctx.save();
  ctx.rotate(aimAngle);
  ctx.fillStyle = locked ? '#3fd4b8' : '#e04f30';
  ctx.strokeStyle = '#181512';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(14.5, -4.5);
  ctx.lineTo(16.5, 0);
  ctx.lineTo(14.5, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Center pinpoint dot
  ctx.fillStyle = '#181512';
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = locked ? '#ffe88a' : clicking ? '#fff3a8' : '#e04f30';
  ctx.beginPath();
  ctx.arc(0, 0, 2.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawOrbitBlades(
  ctx: CanvasRenderingContext2D,
  p: Player,
  count: number,
  orbitAngle: number,
  clock: number
) {
  if (count <= 0) return;
  const radius = 56;
  ctx.save();
  ctx.translate(p.x, p.y);
  for (let i = 0; i < count; i++) {
    const a = orbitAngle + (i * Math.PI * 2) / count;
    const bx = Math.cos(a) * radius;
    const by = Math.sin(a) * radius;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(a + Math.PI / 2);
    // Faint glowing arc trail behind blade
    ctx.strokeStyle = 'rgba(255, 224, 125, 0.36)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(4, 0);
    ctx.stroke();
    // Forged spirit dagger blade
    ctx.fillStyle = '#fff5d0';
    ctx.strokeStyle = '#d98a1c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-4, -4.5);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Inner bright core
    ctx.fillStyle = Math.sin(clock * 12 + i) > 0 ? '#ffffff' : '#ffcf5c';
    ctx.beginPath();
    ctx.arc(1, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawSpiritShield(
  ctx: CanvasRenderingContext2D,
  p: Player,
  shield: number,
  clock: number
) {
  if (shield <= 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  const r = 34 + Math.sin(clock * 4) * 1.8;
  const g = ctx.createRadialGradient(0, 0, r - 9, 0, 0, r + 3);
  g.addColorStop(0, 'rgba(91, 230, 188, 0)');
  g.addColorStop(0.75, 'rgba(91, 230, 188, 0.2)');
  g.addColorStop(1, 'rgba(255, 232, 138, 0.52)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(130, 245, 214, 0.72)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 8]);
  ctx.rotate(-clock * 0.9);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Orbiting shield charge beads
  for (let i = 0; i < shield; i++) {
    const a = (i * Math.PI * 2) / Math.max(1, shield);
    ctx.fillStyle = '#eafffa';
    ctx.strokeStyle = '#1f8a78';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawAimAssistCone(
  ctx: CanvasRenderingContext2D,
  p: Player,
  aimAngle: number,
  lockedTarget: Enemy | null,
  clock: number
) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const coneR = lockedTarget ? 78 : 66;
  const halfSpread = 0.44;
  const grad = ctx.createRadialGradient(0, 0, 14, 0, 0, coneR);
  if (lockedTarget) {
    grad.addColorStop(0, 'rgba(91, 230, 188, 0.24)');
    grad.addColorStop(1, 'rgba(91, 230, 188, 0.02)');
  } else {
    grad.addColorStop(0, 'rgba(242, 183, 73, 0.16)');
    grad.addColorStop(1, 'rgba(242, 183, 73, 0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, coneR, aimAngle - halfSpread, aimAngle + halfSpread);
  ctx.closePath();
  ctx.fill();

  // Crisp subtle leading arc right in front of feet
  ctx.strokeStyle = lockedTarget ? 'rgba(110, 245, 216, 0.72)' : 'rgba(255, 232, 168, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 32 + Math.sin(clock * 6) * 1.2, aimAngle - 0.52, aimAngle + 0.52);
  ctx.stroke();
  ctx.restore();
}

export function drawLockOnRing(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  clock: number
) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const r = e.radius + 11 + Math.sin(clock * 10) * 1.8;
  ctx.rotate(clock * 1.6);
  ctx.strokeStyle = 'rgba(91, 230, 188, 0.85)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, a - 0.34, a + 0.34);
    ctx.stroke();
  }
  ctx.restore();
}
