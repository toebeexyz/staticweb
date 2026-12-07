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
    id: 'bananas', name: 'Bananas', emoji: '🍌', itemCode: '61480', defaultWeight: 300, pieceWeight: 100, singular: 'banana', plural: 'bananas',
    presets: [['1 banana', 100], ['3 bananas', 300], ['5 bananas', 500], ['1 kg', 1000], ['2 kg', 2000]],
  },
  {
    id: 'potatoes', name: 'Baking potatoes', emoji: '🥔', itemCode: '62410', defaultWeight: 500, pieceWeight: 250, singular: 'potato', plural: 'potatoes',
    presets: [['250 g', 250], ['500 g', 500], ['1 kg', 1000], ['2 kg', 2000], ['5 kg', 5000]],
  },
  {
    id: 'carrots', name: 'Carrots', emoji: '🥕', itemCode: '67730', defaultWeight: 500, pieceWeight: 100, singular: 'carrot', plural: 'carrots',
    presets: [['100 g', 100], ['250 g', 250], ['500 g', 500], ['1 kg', 1000], ['2 kg', 2000]],
  },
  {
    id: 'broccoli', name: 'Loose broccoli', emoji: '🥦', itemCode: '68280', defaultWeight: 300, pieceWeight: 300, singular: 'head of broccoli', plural: 'heads of broccoli',
    presets: [['100 g', 100], ['250 g', 250], ['500 g', 500], ['750 g', 750], ['1 kg', 1000]],
  },
];

const weightSlider = document.querySelector('#wt');
const weightNumber = document.querySelector('#wn');
const prefixInput = document.querySelector('#px');
const itemInput = document.querySelector('#ic');
const encodingInput = document.querySelector('#en');
const pricePerKgInput = document.querySelector('#pk');
const priceSetting = document.querySelector('#pr');
const productsContainer = document.querySelector('#pd');
const presetsContainer = document.querySelector('#ps');
const selectedProductLabel = document.querySelector('#sp');
const weightEquivalent = document.querySelector('#we');
const barcodeSvg = document.querySelector('#bc');
const digitDisplay = document.querySelector('#bd');
const statusDisplay = document.querySelector('#bs');
const copyButton = document.querySelector('#co');
const downloadButton = document.querySelector('#dw');
const toast = document.querySelector('#to');
let activeNumber = '';
let toastTimer;
let selectedProduct = products[0];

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
    if (tab.dataset.module === 'qm' && !window.QRCodeGenerator && !window.qrModuleLoading) {
      window.qrModuleLoading = true;
      const script = document.createElement('script');
      script.src = 'qr.js';
      script.onload = () => { window.qrModuleLoading = false; };
      script.onerror = () => {
        window.qrModuleLoading = false;
        document.querySelector('#qst').textContent = 'Could not load the QR generator. Try again.';
      };
      document.body.append(script);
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

function drawBarcode(value) {
  const bits = encodeEan13(value);
  const moduleWidth = 2.5;
  const quiet = 12 * moduleWidth;
  const barTop = 10;
  const normalHeight = 92;
  const guardHeight = 101;
  const barcodeWidth = bits.length * moduleWidth;
  const width = barcodeWidth + quiet * 2;
  const height = 134;

  barcodeSvg.replaceChildren();
  barcodeSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  barcodeSvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  barcodeSvg.setAttribute('aria-label', `EAN-13 barcode ${value}`);
  barcodeSvg.setAttribute('width', width);
  barcodeSvg.setAttribute('height', height);
  barcodeSvg.append(svgElement('rect', { width, height, fill: '#ffffff' }));

  for (let index = 0; index < bits.length; index += 1) {
    if (bits[index] !== '1') continue;
    const isGuard = index < 3 || (index >= 45 && index < 50) || index >= 92;
    barcodeSvg.append(svgElement('rect', {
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
    barcodeSvg.append(text);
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

  if (!Number.isInteger(weight) || weight < 50 || weight > 5000 || weight % 10 !== 0) {
    setInvalid('Enter a weight from 50 to 5,000 g in 10 g steps');
    return;
  }

  let encodedValue;
  if (encodingInput.value === 'tens') {
    encodedValue = weight / 10;
  } else if (encodingInput.value === 'price') {
    const pricePerKg = Number(pricePerKgInput.value);
    if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
      setInvalid('Enter a price per kg');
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

function updateWeight(value) {
  weightSlider.value = value;
  weightNumber.value = value;
  const progress = ((Number(value) - Number(weightSlider.min)) / (Number(weightSlider.max) - Number(weightSlider.min))) * 100;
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
  priceSetting.hidden = encodingInput.value !== 'price';
  updateBarcode();
});
pricePerKgInput.addEventListener('input', updateBarcode);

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
priceSetting.hidden = encodingInput.value !== 'price';
updateWeight(weightNumber.value);
