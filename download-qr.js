const downloadParams = new URLSearchParams(window.location.search);
const downloadFragment = window.location.hash.slice(1);
const downloadText = downloadFragment || downloadParams.get('text');
const downloadSvg = document.querySelector('#dq');
const downloadContent = document.querySelector('#dc');
const downloadMessage = document.querySelector('#dm');
const downloadPngButton = document.querySelector('#dp');
let downloadMatrix = null;

function prepareDownloadQr() {
  if (downloadText === null) {
    downloadMessage.textContent = 'No QR code content was provided.';
    downloadMessage.classList.add('iv');
    downloadPngButton.disabled = true;
    return;
  }

  downloadContent.textContent = `${downloadText.slice(0, 6)} ${downloadText.slice(6, 10)} ${downloadText.slice(10, 14)} ${downloadText.slice(14)}`;
  const bytes = [...new TextEncoder().encode(downloadText)];
  const capacityIndex = [19, 34, 55, 80, 108].findIndex((capacity) => bytes.length <= capacity - 2);
  if (capacityIndex === -1) {
    downloadMessage.textContent = 'This text is too long for the QR image.';
    downloadMessage.classList.add('iv');
    downloadPngButton.disabled = true;
    return;
  }

  downloadMatrix = window.QRCodeGenerator.makeQrMatrix(bytes, capacityIndex + 1);
  window.QRCodeGenerator.renderQr(downloadMatrix, downloadText, downloadSvg, true);
  downloadMessage.textContent = 'Ready';
}

async function downloadPng() {
  if (downloadText === null || !downloadMatrix) return;

  try {
    const png = await window.QRCodeGenerator.renderPng(downloadMatrix, downloadText);
    const pngUrl = URL.createObjectURL(png);
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = 'clubcard-qr.png';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
  } catch {
    downloadMessage.textContent = 'Could not create the image. Try again.';
  }
}

downloadPngButton.addEventListener('click', downloadPng);
prepareDownloadQr();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
