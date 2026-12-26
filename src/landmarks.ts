import { APP_DATA, type LocationId, getLocationById } from './gameData';

// 地点イラスト画像のメモリキャッシュ（読み込み完了後に自動で高品質イラストを表示）
const locationImageCache = new Map<LocationId, HTMLImageElement>();

function getLoadedLocationImage(locationId: LocationId): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = locationImageCache.get(locationId);
  if (!img) {
    const loc = getLocationById(locationId);
    if (!loc.imagePath) return null;
    img = new Image();
    img.decoding = 'async';
    img.src = loc.imagePath;
    locationImageCache.set(locationId, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focusX = 0.5,
  focusY = 0.5,
  zoom = 1.08
) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (iw <= 0 || ih <= 0) return;
  const targetRatio = dw / dh;
  const imgRatio = iw / ih;
  let sw: number;
  let sh: number;
  if (imgRatio > targetRatio) {
    sh = ih / zoom;
    sw = sh * targetRatio;
  } else {
    sw = iw / zoom;
    sh = sw / targetRatio;
  }
  const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * focusX));
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * focusY));
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

// 起動直後から7地点すべてを先読み
if (typeof Image !== 'undefined') {
  APP_DATA.locations.forEach((loc) => {
    getLoadedLocationImage(loc.id);
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawParkingBayRow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bays: number,
  leaveEmptyIdx = 1
) {
  ctx.fillStyle = '#8b9099';
  ctx.strokeStyle = APP_DATA.theme.ink;
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 253, 245, 0.88)';
  ctx.lineWidth = 2.4;
  const bayW = w / bays;
  for (let i = 1; i < bays; i++) {
    ctx.beginPath();
    ctx.moveTo(x + bayW * i, y + 6);
    ctx.lineTo(x + bayW * i, y + h - 6);
    ctx.stroke();
  }

  const colors = ['#74b4ed', '#f5c74c', '#f07c6b', '#87d17d'];
  for (let i = 0; i < bays; i++) {
    if (i === leaveEmptyIdx) continue;
    const cx = x + bayW * (i + 0.5);
    const cy = y + h * 0.5;
    ctx.fillStyle = colors[i % colors.length];
    ctx.strokeStyle = APP_DATA.theme.ink;
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, cx - 10, cy - 15, 20, 30, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7590a3';
    drawRoundedRect(ctx, cx - 7, cy - 9, 14, 7, 2);
    ctx.fill();
  }
}

/**
 * まだ もじが よめない 幼児でも ひとめで わかる おおきな 地点イラストアイコン
 * （分かれ道の かんばん や、もくてきち バナーで つかう）
 */
export function drawLocationIcon(
  ctx: CanvasRenderingContext2D,
  locationId: LocationId,
  x: number,
  y: number,
  radius: number,
  time = 0
) {
  const ink = APP_DATA.theme.ink;
  const s = radius / 30;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // やわらかな まるい はいけい
  const bgMap: Record<LocationId, string> = {
    kindergarten: '#ffe4ea',
    mall: '#fff1cc',
    station: '#ddf3e0',
    office: '#dcecfc',
    supermarket: '#e5f5d8',
    airport: '#d8f1fc',
    restaurant: '#ffe4dc',
  };
  ctx.fillStyle = bgMap[locationId];
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  const img = getLoadedLocationImage(locationId);
  if (img) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.clip();
    drawImageCover(
      ctx,
      img,
      -27,
      -27,
      54,
      54,
      locationId === 'airport' ? 0.36 : 0.5,
      locationId === 'airport' ? 0.56 : 0.5,
      locationId === 'restaurant' ? 1.12 : 1.06
    );
    ctx.restore();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.stroke();

  if (locationId === 'kindergarten') {
    // あかい やね＋とけい＋きいろい はた
    ctx.fillStyle = '#f9e3b4';
    drawRoundedRect(ctx, -15, -4, 30, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef6a56';
    ctx.beginPath();
    ctx.moveTo(-19, -2);
    ctx.lineTo(0, -18);
    ctx.lineTo(19, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8ac8f2';
    ctx.fillRect(-10, 2, 7, 7);
    ctx.fillRect(3, 2, 7, 7);
    ctx.strokeRect(-10, 2, 7, 7);
    ctx.strokeRect(3, 2, 7, 7);
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.arc(0, -7, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // ちいさい はた
    ctx.fillStyle = '#ffd54a';
    ctx.beginPath();
    ctx.moveTo(10, -18);
    ctx.lineTo(20, -14 + Math.sin(time * 5) * 1.2);
    ctx.lineTo(10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (locationId === 'mall') {
    // おかいもの ばっぐ
    ctx.strokeStyle = '#c97816';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -9, 7, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#ff9259';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-13, -8);
    ctx.lineTo(13, -8);
    ctx.lineTo(16, 15);
    ctx.lineTo(-16, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe159';
    ctx.beginPath();
    ctx.arc(0, 3, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (locationId === 'station') {
    // でんしゃ
    ctx.strokeStyle = '#7c746a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, 16);
    ctx.lineTo(16, 16);
    ctx.stroke();

    ctx.fillStyle = '#52bf72';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -14, -15, 28, 28, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(-13, 1, 26, 4);
    ctx.fillStyle = '#9cd6f7';
    drawRoundedRect(ctx, -10, -10, 20, 9, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffea75';
    ctx.beginPath();
    ctx.arc(-8, 9, 2.8, 0, Math.PI * 2);
    ctx.arc(8, 9, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (locationId === 'office') {
    // たかい びる
    ctx.fillStyle = '#4e8ed1';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -13, -18, 26, 35, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8f5ff';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(-9 + c * 7, -12 + r * 8, 4.5, 5);
      }
    }
    ctx.fillStyle = '#ffe585';
    ctx.fillRect(-4, 11, 8, 6);
  } else if (locationId === 'supermarket') {
    // かご＋おおきな あかい りんご
    ctx.fillStyle = '#68b863';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -15, -1, 30, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#528040';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.lineTo(-7, 13);
    ctx.moveTo(0, 2);
    ctx.lineTo(0, 13);
    ctx.moveTo(7, 2);
    ctx.lineTo(7, 13);
    ctx.stroke();
    // あかい りんご
    ctx.fillStyle = '#ef493c';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#73cc65';
    ctx.beginPath();
    ctx.ellipse(5, -16, 5.5, 3, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (locationId === 'airport') {
    // ひこうき（ななめ上にとぶ！）
    ctx.save();
    ctx.rotate(-0.55);
    ctx.fillStyle = '#4fa3f0';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    // つばさ
    ctx.beginPath();
    ctx.moveTo(-2, -17);
    ctx.lineTo(7, -17);
    ctx.lineTo(4, 0);
    ctx.lineTo(7, 17);
    ctx.lineTo(-2, 17);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // どうたい
    ctx.fillStyle = '#fffdf7';
    drawRoundedRect(ctx, -18, -5, 36, 10, 5);
    ctx.fill();
    ctx.stroke();
    // びよく
    ctx.fillStyle = '#ef6a56';
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.lineTo(-19, -9);
    ctx.lineTo(-11, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // レストラン：しろい おさら＋ふぉーく＋ないふ
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#c94c38';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 1, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd257';
    ctx.beginPath();
    ctx.arc(0, 1, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // ふぉーく（ひだり）
    ctx.strokeStyle = '#5c534a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-19, 13);
    ctx.lineTo(-19, -11);
    ctx.moveTo(-22, -11);
    ctx.lineTo(-22, -4);
    ctx.moveTo(-16, -11);
    ctx.lineTo(-16, -4);
    ctx.stroke();
    // ないふ（みぎ）
    ctx.beginPath();
    ctx.moveTo(19, 13);
    ctx.lineTo(19, -12);
    ctx.stroke();
    ctx.fillStyle = '#d3dae0';
    ctx.beginPath();
    ctx.moveTo(19, -12);
    ctx.quadraticCurveTo(24, -4, 19, 2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * 分かれ道で 左右それぞれの 道路の うえに 大胆に 表示する おおきな イラスト付き かんばん
 */
export function drawLocationForkSign(
  ctx: CanvasRenderingContext2D,
  locationId: LocationId,
  centerX: number,
  side: 'left' | 'right',
  y: number,
  branchWidth: number,
  maxWidth: number,
  clampToViewport: boolean,
  time: number
) {
  const loc = getLocationById(locationId);
  const ink = APP_DATA.theme.ink;

  // 長い名前でも大きく読めるワイドな比率
  const isLong = loc.label.length >= 6;
  const baseW = isLong ? 176 : 158;
  const baseH = 152;
  const desiredW = Math.max(122, branchWidth * 1.02);
  const allowedW = Math.max(96, Math.min(220, maxWidth));
  const scale = Math.max(0.6, Math.min(1.22, Math.min(desiredW, allowedW) / baseW));
  const pulse = 1 + Math.sin(time * 4.2 + (side === 'left' ? 0 : 1.1)) * 0.025;

  let drawX = centerX;
  if (clampToViewport) {
    const viewW =
      ctx.canvas.width / (window.devicePixelRatio ? Math.min(window.devicePixelRatio, 2) : 1);
    const halfDrawn = (baseW * scale) / 2;
    drawX = Math.max(halfDrawn + 4, Math.min(viewW - halfDrawn - 4, centerX));
  }

  ctx.save();
  ctx.translate(drawX, y);
  ctx.scale(scale * pulse, scale * pulse);

  // 道路の上で くっきり 浮かび上がる かげ
  ctx.fillStyle = 'rgba(30, 26, 22, 0.32)';
  drawRoundedRect(ctx, -baseW / 2 + 3, -baseH / 2 + 8, baseW, baseH, 24);
  ctx.fill();

  // 上をさす おおきな 方向やじるし（ひだり・みぎ どちらの道か ひとめで わかる！）
  const arrowTilt = side === 'left' ? -0.18 : 0.18;
  ctx.save();
  ctx.translate(side === 'left' ? -8 : 8, -baseH / 2 - 4);
  ctx.rotate(arrowTilt);
  ctx.fillStyle = loc.roofColor;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(30, 2);
  ctx.lineTo(13, 2);
  ctx.lineTo(13, 14);
  ctx.lineTo(-13, 14);
  ctx.lineTo(-13, 2);
  ctx.lineTo(-30, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const img = getLoadedLocationImage(locationId);
  const labelFontSize = isLong
    ? loc.label.length >= 9
      ? 16
      : 19
    : loc.label.length >= 4
      ? 23
      : 27;

  if (img) {
    // 看板いっぱいに 地点イラストを ひろげて 表示（丸い枠なし！）
    ctx.fillStyle = '#fffdf4';
    drawRoundedRect(ctx, -baseW / 2, -baseH / 2, baseW, baseH, 24);
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, -baseW / 2 + 2, -baseH / 2 + 2, baseW - 4, baseH - 4, 22);
    ctx.clip();

    drawImageCover(
      ctx,
      img,
      -baseW / 2,
      -baseH / 2,
      baseW,
      baseH,
      locationId === 'airport' ? 0.42 : 0.5,
      locationId === 'airport' ? 0.56 : 0.48,
      locationId === 'restaurant' ? 1.12 : 1.04
    );

    // 名前が くっきり 読めるように、下端に やわらかな クリーム色の 帯をかさねる
    const bandH = 38;
    const bandY = baseH / 2 - bandH;
    ctx.fillStyle = 'rgba(255, 253, 244, 0.9)';
    ctx.fillRect(-baseW / 2, bandY, baseW, bandH);

    // 帯の さかいめに さりげない テーマカラーの ライン
    ctx.strokeStyle = loc.roofColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-baseW / 2, bandY);
    ctx.lineTo(baseW / 2, bandY);
    ctx.stroke();

    ctx.restore();

    // おおきな かんばん ぼーど枠（太い テーマカラー枠 ＋ インク枠）
    ctx.strokeStyle = loc.roofColor;
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, -baseW / 2, -baseH / 2, baseW, baseH, 24);
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -baseW / 2, -baseH / 2, baseW, baseH, 24);
    ctx.stroke();

    // 太くて くっきり よみやすい ちてんの なまえ
    ctx.fillStyle = '#3d250d';
    ctx.font = `900 ${labelFontSize}px "M PLUS Rounded 1c", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(loc.label, 0, bandY + bandH / 2 - 2, baseW - 22);
  } else {
    // 画像読み込み中のフォールバック表示
    ctx.fillStyle = '#fffdf4';
    ctx.strokeStyle = loc.roofColor;
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, -baseW / 2, -baseH / 2, baseW, baseH, 24);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -baseW / 2, -baseH / 2, baseW, baseH, 24);
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = loc.accentColor;
    ctx.globalAlpha = 0.28;
    drawRoundedRect(ctx, -baseW / 2 + 9, 20, baseW - 18, 46, 14);
    ctx.fill();
    ctx.restore();

    drawLocationIcon(ctx, locationId, 0, -24, 40, time);

    ctx.fillStyle = '#3d250d';
    ctx.font = `900 ${labelFontSize}px "M PLUS Rounded 1c", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(loc.label, 0, 44, baseW - 22);
  }

  ctx.restore();
}

/**
 * 地点名だけの おおきな ぷれーと（「しゅっぱつ：」などの まえおきは 不要！）
 */
function drawBigLocationNameplate(
  ctx: CanvasRenderingContext2D,
  label: string,
  accentBorder: string,
  y: number
) {
  const fontSize = label.length >= 8 ? 20 : label.length >= 5 ? 23 : 26;
  ctx.font = `900 ${fontSize}px "M PLUS Rounded 1c", sans-serif`;
  const textW = ctx.measureText(label).width;
  const pillW = Math.max(138, textW + 34);
  const pillH = fontSize + 18;

  ctx.fillStyle = '#fffdf4';
  ctx.strokeStyle = accentBorder;
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, -pillW / 2, y - pillH / 2, pillW, pillH, 18);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = APP_DATA.theme.ink;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -pillW / 2, y - pillH / 2, pillW, pillH, 18);
  ctx.stroke();

  ctx.fillStyle = '#422a11';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, y + 1);
}

/**
 * 1車線道路の 左右両側に 各地点の特徴的な建物・遊び場・駐車場・飛行機・電車などを大きく配置
 */
export function drawLocationLandmark(
  ctx: CanvasRenderingContext2D,
  locationId: LocationId,
  roadEdgeX: number,
  side: 'left' | 'right',
  centerY: number,
  availableWidth: number,
  variant: 'main' | 'companion',
  time: number
) {
  const loc = getLocationById(locationId);
  const ink = APP_DATA.theme.ink;

  const maxLotW = Math.max(104, Math.min(254, availableWidth - 12));
  const scale = Math.max(0.54, Math.min(1.12, maxLotW / 206));
  const dir = side === 'left' ? -1 : 1;
  const centerX = roadEdgeX + dir * (14 + (200 * scale) / 2);

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(scale, scale);

  // 道路と つなぐ 出入り口（ドライブウェイ）
  ctx.fillStyle = '#8b9099';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  if (side === 'left') {
    ctx.fillRect(88, -28, 36, 56);
    ctx.beginPath();
    ctx.moveTo(88, -28);
    ctx.lineTo(124, -28);
    ctx.moveTo(88, 28);
    ctx.lineTo(124, 28);
    ctx.stroke();
  } else {
    ctx.fillRect(-124, -28, 36, 56);
    ctx.beginPath();
    ctx.moveTo(-124, -28);
    ctx.lineTo(-88, -28);
    ctx.moveTo(-124, 28);
    ctx.lineTo(-88, 28);
    ctx.stroke();
  }

  // 敷地の ベース
  const lotBg =
    locationId === 'kindergarten'
      ? '#d8f0a8'
      : locationId === 'airport'
        ? '#c7cfd6'
        : locationId === 'station'
          ? '#d6d2c4'
          : '#e5dfd0';
  ctx.fillStyle = lotBg;
  ctx.strokeStyle = '#75634a';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -100, -118, 200, 236, 20);
  ctx.fill();
  ctx.stroke();

  if (variant === 'main') {
    drawMainLot(ctx, locationId, ink, time);
    drawBigLocationNameplate(ctx, loc.label, loc.roofColor, -142);
  } else {
    drawCompanionLot(ctx, locationId, ink, time);
  }

  ctx.restore();
}

function drawMainLot(
  ctx: CanvasRenderingContext2D,
  locationId: LocationId,
  ink: string,
  time: number
) {
  const img = getLoadedLocationImage(locationId);
  if (img) {
    // 絵本イラストを額縁風に大きく表示＋下に小さな駐車スペース
    ctx.fillStyle = '#fffdf4';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -90, -108, 180, 148, 14);
    ctx.fill();
    ctx.save();
    drawRoundedRect(ctx, -84, -102, 168, 136, 10);
    ctx.clip();
    drawImageCover(
      ctx,
      img,
      -84,
      -102,
      168,
      136,
      locationId === 'airport' ? 0.44 : 0.5,
      locationId === 'airport' ? 0.54 : 0.5,
      locationId === 'restaurant' ? 1.1 : 1.04
    );
    ctx.restore();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    drawRoundedRect(ctx, -90, -108, 180, 148, 14);
    ctx.stroke();

    drawParkingBayRow(ctx, -84, 50, 168, 54, 4);
    return;
  }

  if (locationId === 'kindergarten') {
    ctx.fillStyle = '#f5dfb3';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, -84, -102, 168, 92, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ef6a56';
    drawRoundedRect(ctx, -88, -108, 176, 48, 10);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffaea0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-76, -84);
    ctx.lineTo(76, -84);
    ctx.stroke();

    ctx.fillStyle = '#9fd3f5';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    [-58, -26, 26, 58].forEach((wx) => {
      drawRoundedRect(ctx, wx - 11, -50, 22, 20, 4);
      ctx.fill();
      ctx.stroke();
    });
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.arc(0, -84, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -84);
    ctx.lineTo(0, -91);
    ctx.moveTo(0, -84);
    ctx.lineTo(6, -84);
    ctx.stroke();

    ctx.strokeStyle = '#6b4d24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-66, 12);
    ctx.lineTo(-66, -12);
    ctx.stroke();
    ctx.fillStyle = '#ffd54a';
    ctx.beginPath();
    ctx.moveTo(-66, -12);
    ctx.lineTo(-42, -5 + Math.sin(time * 5) * 2);
    ctx.lineTo(-66, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f2dca0';
    ctx.strokeStyle = '#9e7c44';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -78, 22, 74, 52, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff7b8a';
    ctx.beginPath();
    ctx.arc(-44, 48, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5bb9f0';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, 18, 24, 58, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd54a';
    drawRoundedRect(ctx, 4, 20, 22, 30, 5);
    ctx.fill();
    ctx.stroke();

    ['#ff8fa3', '#ffe066', '#ffffff', '#ff9f66'].forEach((fc, idx) => {
      ctx.fillStyle = fc;
      ctx.beginPath();
      ctx.arc(-68 + idx * 45, 92, 6.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (locationId === 'mall') {
    ctx.fillStyle = '#fff5e0';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    drawRoundedRect(ctx, -86, -104, 172, 106, 14);
    ctx.fill();
    ctx.stroke();

    ['#ff7a66', '#ffcb47', '#5db87a', '#5ca6e6'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(-82 + i * 41, -100, 41, 22);
    });
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-82, -100, 164, 22);

    ctx.fillStyle = '#9dd4f5';
    ctx.beginPath();
    ctx.ellipse(0, -40, 46, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-40, -40);
    ctx.lineTo(40, -40);
    ctx.moveTo(0, -64);
    ctx.lineTo(0, -16);
    ctx.stroke();

    ctx.fillStyle = '#73ccf2';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 18, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9f5ff';
    ctx.beginPath();
    ctx.arc(0, 18, 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.fill();

    drawParkingBayRow(ctx, -84, 46, 168, 56, 4);
  } else if (locationId === 'station') {
    ctx.fillStyle = '#8b8478';
    ctx.fillRect(-96, -106, 192, 42);
    ctx.strokeStyle = '#5c5347';
    ctx.lineWidth = 3;
    for (let rx = -88; rx <= 88; rx += 14) {
      ctx.beginPath();
      ctx.moveTo(rx, -104);
      ctx.lineTo(rx, -66);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d7dde3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-96, -96);
    ctx.lineTo(96, -96);
    ctx.moveTo(-96, -74);
    ctx.lineTo(96, -74);
    ctx.stroke();

    const trainX = Math.sin(time * 0.9) * 28;
    ctx.fillStyle = '#5ec276';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, trainX - 58, -99, 116, 28, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(trainX - 55, -86, 110, 5);
    ctx.fillStyle = '#9fd3f5';
    [-40, -18, 4, 26].forEach((wx) => {
      ctx.fillRect(trainX + wx, -95, 14, 7);
    });

    ctx.fillStyle = '#e8dfc5';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -88, -62, 176, 36, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(-84, -59, 168, 5);

    ctx.fillStyle = '#fff6e0';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, -78, -22, 156, 74, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5a7085';
    drawRoundedRect(ctx, -84, -26, 168, 42, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -5, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(0, -14);
    ctx.moveTo(0, -5);
    ctx.lineTo(8, -2);
    ctx.stroke();

    drawParkingBayRow(ctx, -78, 60, 156, 46, 3);
  } else if (locationId === 'office') {
    ctx.fillStyle = 'rgba(45, 58, 72, 0.25)';
    drawRoundedRect(ctx, -64, -90, 150, 130, 12);
    ctx.fill();

    ctx.fillStyle = '#5d98d1';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    drawRoundedRect(ctx, -76, -104, 152, 124, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dce6f0';
    drawRoundedRect(ctx, -62, -92, 124, 98, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8cc2f2';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(-52 + c * 28, -80 + r * 26, 20, 18);
      }
    }

    ctx.fillStyle = '#486d94';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, -38, 12, 76, 18, 6);
    ctx.fill();
    ctx.stroke();

    drawParkingBayRow(ctx, -84, 42, 168, 58, 4);
  } else if (locationId === 'supermarket') {
    ctx.fillStyle = '#fff9ec';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    drawRoundedRect(ctx, -88, -104, 176, 98, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#68b863';
    drawRoundedRect(ctx, -90, -108, 180, 42, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f08b36';
    drawRoundedRect(ctx, -86, -24, 172, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ef4c3e';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -86, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#67be63';
    ctx.beginPath();
    ctx.ellipse(6, -100, 7, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#9cd4f5';
    drawRoundedRect(ctx, -36, -6, 72, 14, 4);
    ctx.fill();
    ctx.stroke();

    drawParkingBayRow(ctx, -86, 30, 172, 68, 4);
  } else if (locationId === 'airport') {
    ctx.fillStyle = '#8b949e';
    drawRoundedRect(ctx, -92, -108, 184, 72, 10);
    ctx.fill();
    ctx.strokeStyle = '#fffdf7';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(-82, -72);
    ctx.lineTo(82, -72);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(0, -72);
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -34);
    ctx.lineTo(14, -34);
    ctx.lineTo(4, 0);
    ctx.lineTo(14, 34);
    ctx.lineTo(-10, 34);
    ctx.lineTo(-16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, -46, -10, 88, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4fa3f0';
    ctx.fillRect(-30, -3, 60, 6);
    ctx.restore();

    ctx.fillStyle = '#5bc0eb';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, -84, -22, 140, 66, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9f2fc';
    drawRoundedRect(ctx, -74, -12, 120, 26, 8);
    ctx.fill();

    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.arc(68, 6, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#75b8db';
    ctx.beginPath();
    ctx.arc(68, 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawParkingBayRow(ctx, -84, 54, 168, 48, 3);
  } else {
    ctx.fillStyle = '#fff2dd';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    drawRoundedRect(ctx, -84, -102, 168, 92, 14);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e85b48' : '#fffdf7';
      ctx.fillRect(-84 + i * 24, -102, 24, 34);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -84, -102, 168, 34, 8);
    ctx.stroke();

    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#c94c38';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -40, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd04a';
    ctx.beginPath();
    ctx.arc(0, -40, 10, 0, Math.PI * 2);
    ctx.fill();

    [
      { x: -50, c: '#ff8266' },
      { x: 50, c: '#5db87a' },
    ].forEach((p) => {
      ctx.fillStyle = p.c;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(p.x, 18, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.arc(p.x, 18, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    drawParkingBayRow(ctx, -80, 50, 160, 50, 3);
  }
}

/**
 * 道路の 反対側（もう片方の そと）に 置く おそろいの 風景イラスト
 */
function drawCompanionLot(
  ctx: CanvasRenderingContext2D,
  locationId: LocationId,
  ink: string,
  time: number
) {
  if (locationId === 'kindergarten') {
    // ようちえん：おにわの ぶらんこ＋じゃぐるじむ＋すなば＋はた！
    ctx.fillStyle = '#b9e38a';
    drawRoundedRect(ctx, -88, -104, 176, 208, 16);
    ctx.fill();

    // カラフルな ばんのう はたガーランド
    const flagCols = ['#ff7d87', '#ffd54a', '#6bc5f2', '#95de7a', '#ffaa5e'];
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-80, -88);
    ctx.quadraticCurveTo(0, -68, 80, -88);
    ctx.stroke();
    flagCols.forEach((c, i) => {
      const fx = -60 + i * 30;
      const fy = -82 + Math.sin((i / 4) * Math.PI) * 8;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(fx - 10, fy);
      ctx.lineTo(fx + 10, fy);
      ctx.lineTo(fx, fy + 16 + Math.sin(time * 4 + i) * 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // ぶらんこ
    ctx.strokeStyle = '#6b4d24';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-64, -36);
    ctx.lineTo(14, -36);
    ctx.stroke();
    [-40, -10].forEach((sx) => {
      ctx.fillStyle = '#ef6a56';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      drawRoundedRect(ctx, sx - 12, -26, 24, 14, 5);
      ctx.fill();
      ctx.stroke();
    });

    // まるい すなば
    ctx.fillStyle = '#f2dca0';
    ctx.strokeStyle = '#9e7c44';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(46, -24, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#64b8f0';
    ctx.beginPath();
    ctx.arc(38, -28, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd54a';
    ctx.beginPath();
    ctx.arc(54, -18, 6, 0, Math.PI * 2);
    ctx.fill();

    // チュウリップ ばたけ
    [-56, -26, 4, 34, 64].forEach((fx, i) => {
      ctx.fillStyle = i % 2 === 0 ? '#ff7d87' : '#ffd54a';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(fx, 18, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    drawParkingBayRow(ctx, -82, 46, 164, 54, 3, 0);
  } else if (locationId === 'mall') {
    // ショッピングモール：ふんすいひろば＋かふぇ＋ひろい 駐車場
    ctx.fillStyle = '#f7ecd4';
    drawRoundedRect(ctx, -88, -104, 176, 128, 16);
    ctx.fill();

    // ふんすいひろば
    ctx.fillStyle = '#73ccf2';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-28, -42, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dcf7ff';
    ctx.beginPath();
    ctx.arc(-28, -42, 12 + Math.sin(time * 5) * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // カラフルな ぱらそる きおすく
    [
      { x: 48, y: -62, c: '#ff7a66' },
      { x: 48, y: -14, c: '#5db87a' },
    ].forEach((p) => {
      ctx.fillStyle = p.c;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    drawParkingBayRow(ctx, -84, 36, 168, 66, 4, 2);
  } else if (locationId === 'station') {
    // えき：つづく せんろ＋ふみきり＋ちゅうしゃじょう
    ctx.fillStyle = '#8b8478';
    ctx.fillRect(-96, -106, 192, 42);
    ctx.strokeStyle = '#5c5347';
    ctx.lineWidth = 3;
    for (let rx = -88; rx <= 88; rx += 14) {
      ctx.beginPath();
      ctx.moveTo(rx, -104);
      ctx.lineTo(rx, -66);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d7dde3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-96, -96);
    ctx.lineTo(96, -96);
    ctx.moveTo(-96, -74);
    ctx.lineTo(96, -74);
    ctx.stroke();

    // ふみきり しましまバー
    ctx.fillStyle = '#ffd54a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -78, -50, 156, 12, 4);
    ctx.fill();
    ctx.stroke();
    for (let sx = -70; sx < 70; sx += 24) {
      ctx.fillStyle = '#2d2d2d';
      ctx.fillRect(sx, -50, 10, 12);
    }

    // じてんしゃ おきば
    ctx.fillStyle = '#dbe5eb';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, -78, -22, 156, 48, 8);
    ctx.fill();
    ctx.stroke();
    [-46, -14, 18, 50].forEach((bx, idx) => {
      ctx.strokeStyle = ['#ef5b4a', '#4fa3f0', '#67be63', '#f5c74c'][idx];
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx, -10);
      ctx.lineTo(bx, 16);
      ctx.stroke();
    });

    drawParkingBayRow(ctx, -82, 42, 164, 58, 3, 1);
  } else if (locationId === 'office') {
    // かいしゃ：べっかん びる＋みどりの 広場＋ちゅうしゃじょう
    ctx.fillStyle = '#b9e38a';
    drawRoundedRect(ctx, -88, -104, 176, 128, 14);
    ctx.fill();

    // 小さめのガラスビル
    ctx.fillStyle = '#73aad9';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, -74, -90, 96, 86, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8f5ff';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(-62 + c * 26, -76 + r * 30, 18, 20);
      }
    }

    // 広場のみどり（き 2ほん）
    [
      { x: 54, y: -64 },
      { x: 54, y: -14 },
    ].forEach((t) => {
      ctx.fillStyle = '#68b863';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    drawParkingBayRow(ctx, -84, 38, 168, 64, 4, 1);
  } else if (locationId === 'supermarket') {
    // スーパーマーケット：くだもの テント＋かーとおきば＋おおきな 駐車場
    ctx.fillStyle = '#68b863';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, -84, -102, 168, 44, 12);
    ctx.fill();
    ctx.stroke();

    // ならんだ りんご・みかん・ぶどうアイコン
    const fruits = [
      { x: -46, c: '#ef493c' },
      { x: 0, c: '#f5a133' },
      { x: 46, c: '#8c6cd6' },
    ];
    fruits.forEach((f) => {
      ctx.fillStyle = f.c;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(f.x, -80, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // かーと おきば
    ctx.fillStyle = '#dbe1e6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, -80, -40, 160, 56, 10);
    ctx.fill();
    ctx.stroke();
    [-46, -12, 22, 54].forEach((cx) => {
      ctx.fillStyle = '#f08b36';
      drawRoundedRect(ctx, cx - 10, -28, 20, 28, 4);
      ctx.fill();
      ctx.stroke();
    });

    drawParkingBayRow(ctx, -84, 34, 168, 68, 4, 2);
  } else if (locationId === 'airport') {
    // くうこう：かっそうろ＋もう1だい ひこうき＋れーだー
    ctx.fillStyle = '#737d87';
    drawRoundedRect(ctx, -88, -104, 176, 152, 12);
    ctx.fill();
    ctx.strokeStyle = '#fffdf7';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(0, -94);
    ctx.lineTo(0, 38);
    ctx.stroke();
    ctx.setLineDash([]);

    // ゆっくり うごく ちいさな ひこうき
    const planeY = -36 + Math.sin(time * 0.9) * 14;
    ctx.save();
    ctx.translate(0, planeY);
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-40, -6);
    ctx.lineTo(40, -6);
    ctx.lineTo(14, 10);
    ctx.lineTo(-14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, -10, -34, 20, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5bc0eb';
    ctx.fillRect(-3, -24, 6, 40);
    ctx.restore();

    drawParkingBayRow(ctx, -82, 58, 164, 46, 3, 1);
  } else {
    // レストラン：おそとの がーでん てらす＋ぱらそる＋ちゅうしゃじょう
    ctx.fillStyle = '#d8f0a8';
    drawRoundedRect(ctx, -88, -104, 176, 130, 16);
    ctx.fill();

    // ぱらそる が 4つ ならぶ たのしい おにわ
    [
      { x: -42, y: -62, c: '#e85b48' },
      { x: 42, y: -62, c: '#ffcb47' },
      { x: -42, y: -6, c: '#5db87a' },
      { x: 42, y: -6, c: '#ff8a66' },
    ].forEach((p) => {
      ctx.fillStyle = p.c;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    drawParkingBayRow(ctx, -82, 42, 164, 58, 3, 1);
  }
}
