const EAN_L = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
];
const EAN_G = [
  '0100111', '0110011', '0011011', '0100001', '0011101',
  '0111001', '0000101', '0010001', '0001001', '0010111',
];
const EAN_R = [
  '1110010', '1100110', '1101100', '1000010', '1011100',
  '1001110', '1010000', '1000100', '1001000', '1110100',
];
const FIRST_DIGIT_PARITY = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
];

const products = [
  {
    id: 'bananas', name: 'Bananas', emoji: '🍌', itemCode: '61480', defaultWeight: 390, pieceWeight: 130, pricePerKg: '0.90', singular: 'banana', plural: 'bananas',
    presets: [['1 banana', 130], ['2 bananas', 260], ['3 bananas', 390], ['4 bananas', 520], ['5 bananas', 650]],
  },
  {
    id: 'potatoes', name: 'Baking potatoes', emoji: '🥔', itemCode: '62410', defaultWeight: 650, pieceWeight: 325, pricePerKg: '0.90', singular: 'potato', plural: 'potatoes',
    presets: [['1 potato', 325], ['2 potatoes', 650], ['3 potatoes', 975], ['4 potatoes', 1300], ['5 potatoes', 1625]],
  },
  {
    id: 'carrots', name: 'Carrots', emoji: '🥕', itemCode: '67730', defaultWeight: 390, pieceWeight: 130, pricePerKg: '0.75', singular: 'carrot', plural: 'carrots',
    presets: [['1 carrot', 130], ['2 carrots', 260], ['3 carrots', 390], ['4 carrots', 520], ['5 carrots', 650]],
  },
  {
    id: 'broccoli', name: 'Loose broccoli', emoji: '🥦', itemCode: '68280', defaultWeight: 390, pieceWeight: 390, pricePerKg: '2.39', singular: 'head of broccoli', plural: 'heads of broccoli',
    presets: [['1 head', 390], ['2 heads', 780], ['3 heads', 1170]],
  },
];

const weightSlider = document.querySelector('#wt');
const weightNumber = document.querySelector('#wn');
const prefixInput = document.querySelector('#px');
const itemInput = document.querySelector('#ic');
const encodingInput = document.querySelector('#en');
const pricePerKgInput = document.querySelector('#pk');
const priceTotal = document.querySelector('#tot');
const priceSetting = document.querySelector('#pr');
const productsContainer = document.querySelector('#pd');
const presetsContainer = document.querySelector('#ps');
const selectedProductLabel = document.querySelector('#sp');
const weightEquivalent = document.querySelector('#we');
const barcodeSvg = document.querySelector('#bc');
const eanInput = document.querySelector('#ei');
const eanFormat = document.querySelector('#ef');
const eanSvg = document.querySelector('#es');
const qrCodeSvg = document.querySelector('#eq');
const eanDisplay = document.querySelector('#ev');
const eanStatus = document.querySelector('#et');
const eanCopyButton = document.querySelector('#ec');
const eanSaveButton = document.querySelector('#ed');
const digitDisplay = document.querySelector('#bd');
const statusDisplay = document.querySelector('#bs');
const copyButton = document.querySelector('#co');
const downloadButton = document.querySelector('#dw');
const toast = document.querySelector('#to');
const trolleyStatus = document.querySelector('#as');
const unlockAudio = document.querySelector('#ua');
const lockAudio = document.querySelector('#la');
const trolleyWarning = document.querySelector('#tw');
const trolleyCountdown = document.querySelector('#tct');
const trolleyCancel = document.querySelector('#tca');
const contactQrOverlay = document.querySelector('#cmo');
const contactQrClose = document.querySelector('#ccl');
const contactQrSvg = document.querySelector('#cqr');
const contactQrName = document.querySelector('#cnm');
const contactQrNumber = document.querySelector('#cno');
const contactStatus = document.querySelector('#cst');
const linkQrOverlay = document.querySelector('#qmo');
const linkQrClose = document.querySelector('#qcl');
const linkQrSvg = document.querySelector('#qmr');
const linkQrTitle = document.querySelector('#qmt');
const linkQrLabel = document.querySelector('#qml');
let qrGeneratorPromise;
let activeNumber = '';
let activeEanNumber = '';
let activeEanSvg;
let toastTimer;
let selectedProduct = products[0];
const slotName = document.querySelector('#sn');
const slotCode = document.querySelector('#sb');
const slotPosition = document.querySelector('#po');
const slotNext = document.querySelector('#nx');
const slotSvg = document.querySelector('#sv');
const slotDigits = document.querySelector('#nu');
const slotStatus = document.querySelector('#ss');
const slotTable = document.querySelector('#tbd');
const slotKey = 'toebee-scratchcard-slots-v1';
const slots = Array.from({ length: 20 }, () => ({ name: '', code: '' }));
let slotIndex = 0;
try {
  const storedSlots = JSON.parse(localStorage.getItem(slotKey) || '[]');
  if (Array.isArray(storedSlots)) storedSlots.slice(0, 20).forEach((item, index) => {
    if (item && typeof item.name === 'string' && typeof item.code === 'string') slots[index] = { name: item.name.slice(0, 40), code: item.code.slice(0, 13) };
  });
} catch {}

function saveSlots() {
  try {
    localStorage.setItem(slotKey, JSON.stringify(slots));
    return true;
  } catch {
    slotStatus.textContent = 'Could not save in this browser.';
    return false;
  }
}

function showSlot() {
  const slot = slots[slotIndex];
  slotName.value = slot.name;
  slotCode.value = slot.code;
  slotPosition.textContent = `Position ${slotIndex + 1} of 20`;
  slotSvg.replaceChildren();
  slotDigits.textContent = '';
  if (!slot.code) {
    slotStatus.textContent = 'Add a product name and 12- or 13-digit barcode.';
  } else if (!/^\d{12,13}$/.test(slot.code)) {
    slotStatus.textContent = 'Enter a 12- or 13-digit barcode.';
  } else {
    const value = slot.code.length === 12 ? `0${slot.code}` : slot.code;
    drawBarcode(value, slotSvg);
    slotDigits.textContent = formatDigits(value);
    if (slot.code.length === 12) slotStatus.textContent = `${slot.name || 'Barcode ready'} · UPC-A shown as EAN-13`;
    else if (checkDigit(value.slice(0, 12)) !== value[12]) slotStatus.textContent = `${slot.name || 'Barcode'} · check digit does not match`;
    else slotStatus.textContent = slot.name || 'Barcode ready';
  }
  renderSlotTable();
}

function renderSlotTable() {
  slotTable.replaceChildren();
  for (let index = slots.length - 1; index >= 0; index -= 1) {
    const row = document.createElement('tr');
    for (const value of [String(index + 1), slots[index].name || '—', slots[index].code || '—']) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    slotTable.append(row);
  }
}

function updateSlot() {
  slots[slotIndex] = { name: slotName.value.slice(0, 40), code: slotCode.value.replace(/\D/g, '').slice(0, 13) };
  saveSlots();
  showSlot();
}

function loadQrGenerator() {
  if (window.QRCodeGenerator) return Promise.resolve();
  if (qrGeneratorPromise) return qrGeneratorPromise;
  qrGeneratorPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'qr.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load QR generator'));
    document.body.append(script);
  }).finally(() => { qrGeneratorPromise = undefined; });
  return qrGeneratorPromise;
}

document.querySelectorAll('.tt').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tt').forEach((otherTab) => {
      const selected = otherTab === tab;
      otherTab.classList.toggle('ac', selected);
      otherTab.setAttribute('aria-selected', String(selected));
    });
    document.querySelectorAll('.tm').forEach((module) => {
      module.hidden = module.id !== tab.dataset.module;
    });
    if (tab.dataset.module === 'eg' && window.QRCodeGenerator) updateEanBarcode();
    if (['qm', 'eg', 'cn'].includes(tab.dataset.module)) {
      loadQrGenerator().then(() => {
        if (tab.dataset.module === 'eg') updateEanBarcode();
      }).catch(() => {
        document.querySelector('#qst').textContent = 'Could not load the QR generator. Try again.';
        eanStatus.textContent = 'Could not load the QR generator. Try again.';
        eanStatus.classList.add('iv');
        contactStatus.textContent = 'Could not load QR codes. Try again.';
      });
    }
  });
});

function renderProducts() {
  productsContainer.replaceChildren();
  products.forEach((product) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pc';
    button.dataset.product = product.id;
    button.setAttribute('aria-pressed', String(product.id === selectedProduct.id));

    const emoji = document.createElement('span');
    emoji.className = 'pe';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = product.emoji;
    const name = document.createElement('span');
    name.textContent = product.name;
    button.append(emoji, name);
    button.addEventListener('click', () => selectProduct(product));
    productsContainer.append(button);
  });
}

function renderPresets() {
  presetsContainer.replaceChildren();
  selectedProduct.presets.forEach(([label, weight]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ps';
    button.dataset.weight = String(weight);
    button.setAttribute('aria-pressed', 'false');
    button.textContent = label;
    button.addEventListener('click', () => updateWeight(weight));
    presetsContainer.append(button);
  });
}

function selectProduct(product) {
  selectedProduct = product;
  selectedProductLabel.textContent = product.name;
  itemInput.value = product.itemCode;
  pricePerKgInput.value = product.pricePerKg;
  renderProducts();
  renderPresets();
  updateWeight(product.defaultWeight);
}

function checkDigit(firstTwelve) {
  const total = [...firstTwelve].reduce((sum, digit, index) => {
    return sum + Number(digit) * (index % 2 === 0 ? 1 : 3);
  }, 0);
  return String((10 - (total % 10)) % 10);
}

function updateEanBarcode() {
  const value = eanInput.value.trim();
  const isQr = eanFormat.value === 'qr';
  eanSvg.hidden = isQr;
  qrCodeSvg.hidden = !isQr;
  activeEanNumber = '';
  activeEanSvg = undefined;
  eanDisplay.textContent = value;
  eanSvg.replaceChildren();
  qrCodeSvg.replaceChildren();
  eanCopyButton.disabled = true;
  eanSaveButton.disabled = true;
  eanStatus.classList.remove('iv');

  if (!/^\d{13}$/.test(value)) {
    eanStatus.textContent = 'Enter a 13-digit EAN-13 number.';
    return;
  }
  if (checkDigit(value.slice(0, 12)) !== value[12]) {
    eanStatus.textContent = 'The final digit does not match the EAN-13 check digit.';
    eanStatus.classList.add('iv');
    return;
  }

  if (isQr) {
    if (!window.QRCodeGenerator) {
      eanStatus.textContent = 'Loading QR generator…';
      return;
    }
    const bytes = [...new TextEncoder().encode(value)];
    const matrix = window.QRCodeGenerator.makeQrMatrix(bytes, 1);
    window.QRCodeGenerator.renderQr(matrix, value, qrCodeSvg);
    activeEanSvg = qrCodeSvg;
    eanStatus.textContent = '2D QR code ready.';
  } else {
    drawBarcode(value, eanSvg);
    activeEanSvg = eanSvg;
    eanStatus.textContent = '1D EAN-13 barcode ready.';
  }

  activeEanNumber = value;
  eanCopyButton.disabled = false;
  eanSaveButton.disabled = false;
}

const contactCards = {
  support: { name: 'Tesco Support', number: '0800 323 4040', international: '+448003234040' },
  instore: { name: 'In-store Support', number: '0800 505 555', international: '+44800505555' },
  clubcard: { name: 'Clubcard Support', number: '0800 591 688', international: '+44800591688' },
  mobile: { name: 'Tesco Mobile', number: '0345 301 4455', international: '+443453014455' },
};
const contactHours = {
  support: { weekday: [420, 1380], saturday: null, sunday: [480, 1320] },
  instore: { weekday: [480, 1200], saturday: [480, 1200], sunday: [540, 1080] },
  clubcard: { weekday: [480, 1200], saturday: [540, 1080], sunday: false },
  mobile: null,
};

function updateContactHours() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const day = values.weekday.toLowerCase();
  const minute = Number(values.hour) * 60 + Number(values.minute);
  document.querySelectorAll('.os[data-line]').forEach((line) => {
    const schedule = contactHours[line.dataset.line];
    const key = day === 'saturday' ? 'saturday' : day === 'sunday' ? 'sunday' : 'weekday';
    const hours = schedule?.[key];
    let state;
    let label;
    if (!schedule || hours === null || hours === undefined) {
      state = 'unknown';
      label = 'Hours not listed';
    } else if (hours === false) {
      state = 'closed';
      label = 'Closed now';
    } else if (minute >= hours[0] && minute < hours[1]) {
      state = 'open';
      label = 'Open now';
    } else {
      state = 'closed';
      label = 'Closed now';
    }
    line.classList.remove('open', 'closed', 'unknown');
    line.classList.add(state);
    line.querySelector('.ot').textContent = label;
  });
}

let contactReturnFocus;

async function showContactQr(key, button) {
  const contact = contactCards[key];
  if (!contact) return;
  contactReturnFocus = button;
  contactStatus.textContent = 'Preparing contact QR…';
  try {
    await loadQrGenerator();
    const payload = [
      'BEGIN:VCARD', 'VERSION:3.0', `FN:${contact.name}`,
      `TEL;TYPE=WORK,VOICE:${contact.international}`, 'END:VCARD',
    ].join('\r\n');
    const matrix = window.QRCodeGenerator.makeQrMatrix([...new TextEncoder().encode(payload)], 5);
    window.QRCodeGenerator.renderQr(matrix, payload, contactQrSvg);
    contactQrName.textContent = contact.name;
    contactQrNumber.textContent = contact.number;
    contactStatus.textContent = 'Scan this code with the phone you want to save the contact on.';
    contactQrOverlay.hidden = false;
    contactQrClose.focus();
  } catch {
    contactStatus.textContent = 'Could not create the contact QR. Try again.';
  }
}

function closeContactQr() {
  contactQrOverlay.hidden = true;
  contactReturnFocus?.focus();
}

let linkQrReturnFocus;
async function showLinkQr(button) {
  const url = button.dataset.url;
  if (!url) return;
  linkQrReturnFocus = button;
  linkQrTitle.textContent = button.dataset.title || 'Open link';
  linkQrLabel.textContent = url;
  try {
    await loadQrGenerator();
    const matrix = window.QRCodeGenerator.makeQrMatrix([...new TextEncoder().encode(url)], 5);
    window.QRCodeGenerator.renderQr(matrix, url, linkQrSvg);
    linkQrOverlay.hidden = false;
    linkQrClose.focus();
  } catch {
    linkQrLabel.textContent = 'Could not create the QR code. Try again.';
  }
}
function closeLinkQr() {
  linkQrOverlay.hidden = true;
  linkQrReturnFocus?.focus();
}

function encodeEan13(value) {
  let bits = '101';
  const parity = FIRST_DIGIT_PARITY[Number(value[0])];

  for (let index = 1; index <= 6; index += 1) {
    const digit = Number(value[index]);
    bits += parity[index - 1] === 'L' ? EAN_L[digit] : EAN_G[digit];
  }

  bits += '01010';

  for (let index = 7; index <= 12; index += 1) {
    bits += EAN_R[Number(value[index])];
  }

  return `${bits}101`;
}

function svgElement(name, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  return element;
}

function drawBarcode(value, targetSvg = barcodeSvg) {
  const bits = encodeEan13(value);
  const moduleWidth = 2.5;
  const quiet = 12 * moduleWidth;
  const barTop = 10;
  const normalHeight = 92;
  const guardHeight = 101;
  const barcodeWidth = bits.length * moduleWidth;
  const width = barcodeWidth + quiet * 2;
  const height = 134;

  targetSvg.replaceChildren();
  targetSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  targetSvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  targetSvg.setAttribute('aria-label', `EAN-13 barcode ${value}`);
  targetSvg.setAttribute('width', width);
  targetSvg.setAttribute('height', height);
  targetSvg.append(svgElement('rect', { width, height, fill: '#ffffff' }));

  for (let index = 0; index < bits.length; index += 1) {
    if (bits[index] !== '1') continue;
    const isGuard = index < 3 || (index >= 45 && index < 50) || index >= 92;
    targetSvg.append(svgElement('rect', {
      x: quiet + index * moduleWidth,
      y: barTop,
      width: moduleWidth,
      height: isGuard ? guardHeight : normalHeight,
      fill: '#151515',
    }));
  }

  const labels = [
    { text: value[0], x: quiet - 3, anchor: 'end' },
    { text: value.slice(1, 7), x: quiet + 3 + 21 * moduleWidth, anchor: 'middle' },
    { text: value.slice(7), x: quiet + 50 * moduleWidth + 21 * moduleWidth, anchor: 'middle' },
  ];

  for (const label of labels) {
    const text = svgElement('text', {
      x: label.x,
      y: 128,
      'text-anchor': label.anchor,
      fill: '#171717',
      'font-family': 'Arial, sans-serif',
      'font-size': 15,
      'letter-spacing': 1.1,
    });
    text.textContent = label.text;
    targetSvg.append(text);
  }
}

function formatDigits(value) {
  return `${value[0]} ${value.slice(1, 7)} ${value.slice(7, 12)} ${value[12]}`;
}

function setInvalid(message) {
  activeNumber = '';
  digitDisplay.textContent = '—';
  barcodeSvg.replaceChildren();
  barcodeSvg.setAttribute('aria-label', 'Barcode is unavailable until the settings are valid');
  statusDisplay.classList.add('iv');
  statusDisplay.textContent = message;
  copyButton.disabled = true;
  downloadButton.disabled = true;
}

function updateBarcode() {
  const prefix = prefixInput.value.trim();
  const itemCode = itemInput.value.trim();
  const weight = Number(weightNumber.value);
  updatePriceTotal(weight);
  if (Number.isFinite(weight) && weight > 0) {
    const quantity = weight / selectedProduct.pieceWeight;
    const roundedQuantity = Number(quantity.toFixed(1));
    const unit = roundedQuantity === 1 ? selectedProduct.singular : selectedProduct.plural;
    weightEquivalent.textContent = `≈ ${roundedQuantity} ${unit}`;
  }

  if (!/^\d{2}$/.test(prefix)) {
    setInvalid('Enter a two-digit prefix');
    return;
  }

  if (!/^\d{5}$/.test(itemCode)) {
    setInvalid('Enter a five-digit item code');
    return;
  }

  if (!Number.isInteger(weight) || weight < 50) {
    setInvalid('Enter a whole weight of at least 50 g');
    return;
  }

  let encodedValue;
  if (encodingInput.value === 'tens') {
    encodedValue = weight / 10;
  } else if (encodingInput.value === 'price') {
    const pricePerKg = Number(pricePerKgInput.value);
    if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
      setInvalid('Enter a price per kg in Format options');
      return;
    }
    encodedValue = Math.round((weight / 1000) * pricePerKg * 100);
  } else {
    encodedValue = weight;
  }

  if (!Number.isInteger(encodedValue) || encodedValue > 99999) {
    setInvalid('Encoded value must fit in five digits');
    return;
  }

  const weightField = String(encodedValue).padStart(5, '0');
  const firstTwelve = `${prefix}${itemCode}${weightField}`;
  const value = `${firstTwelve}${checkDigit(firstTwelve)}`;
  activeNumber = value;
  drawBarcode(value);
  digitDisplay.textContent = formatDigits(value);
  statusDisplay.classList.remove('iv');
  statusDisplay.textContent = 'EAN-13 check digit verified';
  copyButton.disabled = false;
  downloadButton.disabled = false;

  document.querySelectorAll('.ps').forEach((button) => {
    const selected = Number(button.dataset.weight) === weight;
    button.classList.toggle('ac', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

function updatePriceTotal(weight = Number(weightNumber.value)) {
  const price = Number(pricePerKgInput.value);
  priceTotal.textContent = Number.isFinite(weight) && Number.isFinite(price) && price > 0
    ? `Estimated price: £${(weight * price / 1000).toFixed(2)}`
    : 'Estimated price: —';
}

function updateWeight(value) {
  weightSlider.value = value;
  weightNumber.value = value;
  const sliderValue = Math.min(Number(weightSlider.max), Math.max(Number(weightSlider.min), Number(value)));
  weightSlider.value = sliderValue;
  const progress = ((sliderValue - Number(weightSlider.min)) / (Number(weightSlider.max) - Number(weightSlider.min))) * 100;
  weightSlider.style.setProperty('--range-progress', `${progress}%`);
  updateBarcode();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('vi');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('vi'), 2200);
}

weightSlider.addEventListener('input', () => updateWeight(weightSlider.value));
weightNumber.addEventListener('input', () => {
  if (weightNumber.value !== '') weightSlider.value = weightNumber.value;
  updateBarcode();
});

prefixInput.addEventListener('input', updateBarcode);
itemInput.addEventListener('input', updateBarcode);
encodingInput.addEventListener('change', () => {
  updateBarcode();
});
pricePerKgInput.addEventListener('input', () => {
  updatePriceTotal();
  updateBarcode();
});
eanInput.addEventListener('input', updateEanBarcode);
eanFormat.addEventListener('change', updateEanBarcode);

eanCopyButton.addEventListener('click', async () => {
  if (!activeEanNumber) return;
  try {
    await navigator.clipboard.writeText(activeEanNumber);
    showToast(`Copied ${activeEanNumber}`);
  } catch {
    showToast('Clipboard unavailable. Select and copy the number above.');
  }
});

eanSaveButton.addEventListener('click', () => {
  if (!activeEanNumber || !activeEanSvg) return;
  const source = new XMLSerializer().serializeToString(activeEanSvg);
  const file = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${eanFormat.value}-${activeEanNumber}.svg`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Barcode SVG saved');
});

document.querySelectorAll('.cq').forEach((button) => {
  if (button.dataset.card) button.addEventListener('click', () => showContactQr(button.dataset.card, button));
  if (button.dataset.url) button.addEventListener('click', () => showLinkQr(button));
});
contactQrClose.addEventListener('click', closeContactQr);
linkQrClose.addEventListener('click', closeLinkQr);
contactQrOverlay.addEventListener('click', (event) => {
  if (event.target === contactQrOverlay) closeContactQr();
});
linkQrOverlay.addEventListener('click', (event) => {
  if (event.target === linkQrOverlay) closeLinkQr();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !contactQrOverlay.hidden) closeContactQr();
  if (event.key === 'Escape' && !linkQrOverlay.hidden) closeLinkQr();
});

async function playTrolleySound(audio, label) {
  unlockAudio.pause();
  lockAudio.pause();
  unlockAudio.currentTime = 0;
  lockAudio.currentTime = 0;
  try {
    await audio.play();
    trolleyCountdown.textContent = 'Transmitting…';
    trolleyStatus.textContent = `${label} Transmitting...`;
    return true;
  } catch {
    trolleyStatus.textContent = `Could not play ${label.toLowerCase()} sound. The WAV file may be missing or invalid.`;
    return false;
  }
}

let trolleyCountdownTimer;
let queuedTrolleySound;
let trolleyReturnFocus;
let trolleyIsPlaying = false;

function finishTrolleyPlayback(message) {
  trolleyIsPlaying = false;
  trolleyWarning.hidden = true;
  trolleyCancel.textContent = 'Cancel';
  trolleyReturnFocus?.focus();
  if (message) trolleyStatus.textContent = message;
}

function cancelTrolleyCountdown() {
  window.clearInterval(trolleyCountdownTimer);
  trolleyCountdownTimer = undefined;
  queuedTrolleySound = undefined;
  finishTrolleyPlayback('Audio cancelled');
}

function beginTrolleyCountdown(sound) {
  if (queuedTrolleySound !== sound) return;
  let seconds = 2;
  trolleyCountdown.textContent = seconds;
  trolleyCountdownTimer = window.setInterval(() => {
    seconds -= 1;
    if (seconds > 0) {
      trolleyCountdown.textContent = seconds;
      return;
    }
    window.clearInterval(trolleyCountdownTimer);
    trolleyCountdownTimer = undefined;
    const sound = queuedTrolleySound;
    queuedTrolleySound = undefined;
    if (sound) {
      trolleyIsPlaying = true;
      trolleyCancel.textContent = 'Stop audio';
      playTrolleySound(sound.audio, sound.label).then((played) => {
        if (!played) finishTrolleyPlayback();
      });
    }
  }, 1000);
}

function startTrolleyCountdown(audio, label, button) {
  window.clearInterval(trolleyCountdownTimer);
  unlockAudio.pause();
  lockAudio.pause();
  audio.currentTime = 0;
  audio.preload = 'auto';
  const sound = { audio, label };
  queuedTrolleySound = sound;
  trolleyReturnFocus = button;
  trolleyCountdown.textContent = 'Loading';
  trolleyCancel.textContent = 'Cancel';
  trolleyWarning.hidden = false;
  trolleyCancel.focus();

  const ready = () => {
    audio.removeEventListener('error', failed);
    beginTrolleyCountdown(sound);
  };
  const failed = () => {
    if (queuedTrolleySound !== sound) return;
    queuedTrolleySound = undefined;
    trolleyStatus.textContent = `Could not load ${label.toLowerCase()} sound. Check the WAV file.`;
    finishTrolleyPlayback();
  };

  if (audio.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) ready();
  else {
    audio.addEventListener('canplaythrough', ready, { once: true });
    audio.addEventListener('error', failed, { once: true });
    audio.load();
  }
}

function stopTrolleyPlayback() {
  unlockAudio.pause();
  lockAudio.pause();
  unlockAudio.currentTime = 0;
  lockAudio.currentTime = 0;
  window.clearInterval(trolleyCountdownTimer);
  trolleyCountdownTimer = undefined;
  queuedTrolleySound = undefined;
  finishTrolleyPlayback('Audio stopped');
}

document.querySelector('#ul').addEventListener('click', (event) => startTrolleyCountdown(unlockAudio, 'Unlock', event.currentTarget));
document.querySelector('#lk').addEventListener('click', (event) => startTrolleyCountdown(lockAudio, 'Lock', event.currentTarget));
document.querySelector('#tca').addEventListener('click', () => {
  if (trolleyIsPlaying) stopTrolleyPlayback();
  else cancelTrolleyCountdown();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !trolleyWarning.hidden) {
    if (trolleyIsPlaying) stopTrolleyPlayback();
    else cancelTrolleyCountdown();
  }
});
unlockAudio.addEventListener('ended', () => finishTrolleyPlayback('Unlock sound finished'));
lockAudio.addEventListener('ended', () => finishTrolleyPlayback('Lock sound finished'));

slotName.addEventListener('input', updateSlot);
slotCode.addEventListener('input', updateSlot);
slotNext.addEventListener('click', () => {
  slotIndex = (slotIndex + 1) % slots.length;
  showSlot();
});

copyButton.addEventListener('click', async () => {
  if (!activeNumber) return;
  try {
    await navigator.clipboard.writeText(activeNumber);
    showToast(`Copied ${activeNumber}`);
  } catch {
    showToast('Clipboard unavailable. Select and copy the number above.');
  }
});

downloadButton.addEventListener('click', () => {
  if (!activeNumber) return;
  const source = new XMLSerializer().serializeToString(barcodeSvg);
  const file = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${selectedProduct.id}-${weightNumber.value}g-${activeNumber}.svg`;
  link.click();
  URL.revokeObjectURL(url);
  showToast('Barcode SVG saved');
});

renderProducts();
renderPresets();
showSlot();
updateContactHours();
window.setInterval(updateContactHours, 60000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateContactHours();
});
pricePerKgInput.value = selectedProduct.pricePerKg;
updateWeight(weightNumber.value);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
