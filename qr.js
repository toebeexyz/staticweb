const qrText = document.querySelector('#qr-content');
const qrLength = document.querySelector('#qr-length');
const qrSvg = document.querySelector('#qr-code');
const qrStatus = document.querySelector('#qr-status');
const qrDownload = document.querySelector('#qr-download');
const qrSavePng = document.querySelector('#qr-save-png');
const qrShare = document.querySelector('#qr-share');
const qrDownloadMode = document.querySelector('#qr-download-mode');
const qrLinkPreview = document.querySelector('#qr-link-preview');
let qrPngPromise = Promise.resolve(null);

const QR_DATA_CODEWORDS = [19, 34, 55, 80, 108];
const QR_ECC_CODEWORDS = [7, 10, 15, 20, 26];

function qrMultiply(a, b) {
  let result = 0;
  while (b > 0) {
    if (b & 1) result ^= a;
    a <<= 1;
    if (a & 0x100) a ^= 0x11d;
    b >>>= 1;
  }
  return result;
}

function qrGeneratorPolynomial(degree) {
  let polynomial = [1];
  let root = 1;
  for (let i = 0; i < degree; i += 1) {
    const next = Array(polynomial.length + 1).fill(0);
    polynomial.forEach((coefficient, index) => {
      next[index] ^= coefficient;
      next[index + 1] ^= qrMultiply(coefficient, root);
    });
    polynomial = next;
    root = qrMultiply(root, 2);
  }
  return polynomial;
}

function qrErrorCorrection(data, degree) {
  const work = [...data, ...Array(degree).fill(0)];
  const generator = qrGeneratorPolynomial(degree);
  for (let i = 0; i < data.length; i += 1) {
    const factor = work[i];
    if (factor === 0) continue;
    for (let j = 0; j < generator.length; j += 1) {
      work[i + j] ^= qrMultiply(generator[j], factor);
    }
  }
  return work.slice(data.length);
}

function qrAppendBits(bits, value, length) {
  for (let shift = length - 1; shift >= 0; shift -= 1) {
    bits.push((value >>> shift) & 1);
  }
}

function qrDataCodewords(bytes, version) {
  const capacity = QR_DATA_CODEWORDS[version - 1];
  const bits = [];
  qrAppendBits(bits, 0b0100, 4);
  qrAppendBits(bits, bytes.length, 8);
  bytes.forEach((byte) => qrAppendBits(bits, byte, 8));

  const capacityBits = capacity * 8;
  for (let i = 0; i < Math.min(4, capacityBits - bits.length); i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    data.push(bits.slice(i, i + 8).reduce((value, bit) => (value << 1) | bit, 0));
  }
  for (let pad = 0; data.length < capacity; pad += 1) {
    data.push(pad % 2 === 0 ? 0xec : 0x11);
  }
  return data;
}

function makeQrMatrix(bytes, version) {
  const size = version * 4 + 17;
  const matrix = Array.from({ length: size }, () => Array(size).fill(false));
  const functionModules = Array.from({ length: size }, () => Array(size).fill(false));

  function setFunction(x, y, dark) {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    matrix[y][x] = dark;
    functionModules[y][x] = true;
  }

  function addFinder(centerX, centerY) {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const x = centerX + dx;
        const y = centerY + dy;
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        setFunction(x, y, distance !== 2 && distance !== 4);
      }
    }
  }

  function addAlignment(centerX, centerY) {
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        setFunction(centerX + dx, centerY + dy, distance !== 1);
      }
    }
  }

  addFinder(3, 3);
  addFinder(size - 4, 3);
  addFinder(3, size - 4);

  for (let i = 8; i < size - 8; i += 1) {
    if (!functionModules[6][i]) setFunction(i, 6, i % 2 === 0);
    if (!functionModules[i][6]) setFunction(6, i, i % 2 === 0);
  }

  const alignmentCenters = [[], [6, 18], [6, 22], [6, 26], [6, 30]][version - 1];
  for (const centerY of alignmentCenters) {
    for (const centerX of alignmentCenters) {
      if (!functionModules[centerY][centerX]) addAlignment(centerX, centerY);
    }
  }

  function drawFormat(mask) {
    const data = (0b01 << 3) | mask;
    let remainder = data << 10;
    for (let bit = 14; bit >= 10; bit -= 1) {
      if (((remainder >>> bit) & 1) !== 0) remainder ^= 0x537 << (bit - 10);
    }
    const format = ((data << 10) | remainder) ^ 0x5412;
    const bitAt = (index) => ((format >>> index) & 1) !== 0;

    for (let i = 0; i <= 5; i += 1) setFunction(8, i, bitAt(i));
    setFunction(8, 7, bitAt(6));
    setFunction(8, 8, bitAt(7));
    setFunction(7, 8, bitAt(8));
    for (let i = 9; i < 15; i += 1) setFunction(14 - i, 8, bitAt(i));

    for (let i = 0; i < 8; i += 1) setFunction(size - 1 - i, 8, bitAt(i));
    for (let i = 8; i < 15; i += 1) setFunction(8, size - 15 + i, bitAt(i));
    setFunction(8, size - 8, true);
  }

  drawFormat(0);

  const data = qrDataCodewords(bytes, version);
  const complete = [...data, ...qrErrorCorrection(data, QR_ECC_CODEWORDS[version - 1])];
  const dataBits = [];
  complete.forEach((byte) => qrAppendBits(dataBits, byte, 8));

  let bitIndex = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right -= 1;
    for (let offset = 0; offset < size; offset += 1) {
      const y = upward ? size - 1 - offset : offset;
      for (let column = 0; column < 2; column += 1) {
        const x = right - column;
        if (functionModules[y][x]) continue;
        let dark = bitIndex < dataBits.length ? dataBits[bitIndex] === 1 : false;
        bitIndex += 1;
        if ((x + y) % 2 === 0) dark = !dark;
        matrix[y][x] = dark;
      }
    }
    upward = !upward;
  }

  drawFormat(0);
  return matrix;
}

function renderQr(matrix, value, targetSvg = qrSvg) {
  const quiet = 4;
  const size = matrix.length;
  const dimension = size + quiet * 2;
  const svgNs = 'http://www.w3.org/2000/svg';
  targetSvg.replaceChildren();
  targetSvg.setAttribute('viewBox', `0 0 ${dimension} ${dimension}`);
  targetSvg.setAttribute('width', dimension);
  targetSvg.setAttribute('height', dimension);
  targetSvg.setAttribute('shape-rendering', 'crispEdges');
  targetSvg.setAttribute('aria-label', `QR code for ${value}`);

  const background = document.createElementNS(svgNs, 'rect');
  background.setAttribute('width', dimension);
  background.setAttribute('height', dimension);
  background.setAttribute('fill', '#fff');
  targetSvg.append(background);

  let pathData = '';
  matrix.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) pathData += `M${x + quiet},${y + quiet}h1v1h-1z`;
    });
  });
  const path = document.createElementNS(svgNs, 'path');
  path.setAttribute('d', pathData);
  path.setAttribute('fill', '#111');
  targetSvg.append(path);
}

function updateQr() {
  const value = qrText.value;
  const downloadLink = new URL('/download.html', 'https://toebee.xyz');
  downloadLink.searchParams.set('text', value);
  const payload = qrDownloadMode.checked ? downloadLink.href : value;
  const payloadBytes = [...new TextEncoder().encode(payload)];
  qrLength.textContent = String(payloadBytes.length);
  qrLinkPreview.hidden = !qrDownloadMode.checked;
  qrLinkPreview.textContent = qrDownloadMode.checked ? downloadLink.href : '';
  const version = QR_DATA_CODEWORDS.findIndex((capacity) => payloadBytes.length <= (capacity - 2));

  if (version === -1) {
    qrSvg.replaceChildren();
    qrPngPromise = Promise.resolve(null);
    qrStatus.textContent = qrDownloadMode.checked
      ? 'This content makes the download link too long for a QR code.'
      : 'Text is too long for this QR code.';
    qrStatus.classList.add('invalid');
    qrDownload.disabled = true;
    qrSavePng.disabled = true;
    qrShare.disabled = true;
    return;
  }

  const selectedVersion = version + 1;
  renderQr(makeQrMatrix(payloadBytes, selectedVersion), payload);
  qrPngPromise = qrSvgToPng(qrSvg).catch(() => null);
  qrStatus.textContent = `QR code · version ${selectedVersion}`;
  qrStatus.classList.remove('invalid');
  qrDownload.disabled = false;
  qrSavePng.disabled = false;
  qrShare.disabled = false;
}

function saveQrSvg() {
  const source = new XMLSerializer().serializeToString(qrSvg);
  const file = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'qr-code.svg';
  link.click();
  URL.revokeObjectURL(url);
}

async function qrSvgToPng(svg) {
  const svgFile = new Blob([new XMLSerializer().serializeToString(svg)], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const svgUrl = URL.createObjectURL(svgFile);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = svgUrl;
    });

    const dimension = Number(svg.getAttribute('width'));
    const canvas = document.createElement('canvas');
    const scale = 16;
    canvas.width = dimension * scale;
    canvas.height = dimension * scale;
    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('PNG creation failed');
    return png;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

async function saveQrPngFile() {
  try {
    const png = await qrPngPromise;
    if (!png) throw new Error('PNG creation failed');
    const url = URL.createObjectURL(png);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'clubcard-qr.png';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    qrStatus.textContent = 'PNG ready to share or save';
  } catch {
    qrStatus.textContent = 'Could not create the PNG. Try saving the SVG.';
    qrStatus.classList.add('invalid');
  }
}

async function shareQrImage() {
  try {
    const png = await qrPngPromise;
    if (!png) throw new Error('PNG creation failed');
    const file = new File([png], 'clubcard-qr.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Clubcard QR code' });
    } else {
      const url = URL.createObjectURL(png);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      qrStatus.textContent = 'PNG saved. Share it from your photos or files.';
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      qrStatus.textContent = 'Could not share the PNG. Try Save PNG instead.';
      qrStatus.classList.add('invalid');
    }
  }
}

function initQrGenerator() {
  qrText.addEventListener('input', updateQr);
  qrDownloadMode.addEventListener('change', updateQr);
  qrDownload.addEventListener('click', saveQrSvg);
  qrSavePng.addEventListener('click', saveQrPngFile);
  qrShare.addEventListener('click', shareQrImage);
  window.updateQrGenerator = updateQr;
  updateQr();
}

window.QRCodeGenerator = { makeQrMatrix, renderQr, svgToPng: qrSvgToPng };
if (qrText && qrLength && qrSvg && qrStatus && qrDownload && qrDownloadMode && qrSavePng && qrShare) initQrGenerator();
