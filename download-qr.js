const downloadParams = new URLSearchParams(window.location.search);
const downloadFragment = window.location.hash.slice(1);
const downloadText = downloadFragment || downloadParams.get('text');
const downloadSvg = document.querySelector('#download-qr');
const downloadContent = document.querySelector('#download-content');
const downloadMessage = document.querySelector('#download-message');
const downloadPngButton = document.querySelector('#download-png');
let downloadImageText = '';

function prepareDownloadQr() {
  if (downloadText === null) {
    downloadMessage.textContent = 'No QR code content was provided.';
    downloadMessage.classList.add('invalid');
    downloadPngButton.disabled = true;
    return;
  }

  downloadContent.textContent = `${downloadText.slice(0, 6)} ${downloadText.slice(6, 10)} ${downloadText.slice(10, 14)} ${downloadText.slice(14)}`;
  const bytes = [...new TextEncoder().encode(downloadText)];
  const capacityIndex = [19, 34, 55, 80, 108].findIndex((capacity) => bytes.length <= capacity - 2);
  if (capacityIndex === -1) {
    downloadMessage.textContent = 'This text is too long for the QR image.';
    downloadMessage.classList.add('invalid');
    downloadPngButton.disabled = true;
    return;
  }

  const matrix = window.QRCodeGenerator.makeQrMatrix(bytes, capacityIndex + 1);
  // Use the same captioned SVG as the live Clubcard preview so the saved PNG
  // contains the title and grouped number as well as the scannable QR modules.
  window.QRCodeGenerator.renderQr(matrix, downloadText, downloadSvg, true);
  downloadMessage.textContent = 'Ready';
}

function downloadPng() {
  if (downloadText === null) return;

  const svgFile = new Blob([new XMLSerializer().serializeToString(downloadSvg)], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const svgUrl = URL.createObjectURL(svgFile);
  const image = new Image();

  image.onload = () => {
    const width = Number(downloadSvg.getAttribute('width'));
    const height = Number(downloadSvg.getAttribute('height'));
    const scale = 16;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(svgUrl);

    canvas.toBlob((pngFile) => {
      if (!pngFile) {
        downloadMessage.textContent = 'Could not create the image. Try saving the page image instead.';
        return;
      }
      const pngUrl = URL.createObjectURL(pngFile);
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = 'clubcard-qr.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
    }, 'image/png');
  };

  image.onerror = () => {
    URL.revokeObjectURL(svgUrl);
    downloadMessage.textContent = 'Could not prepare the image. Try again.';
  };
  image.src = svgUrl;
}

downloadPngButton.addEventListener('click', downloadPng);
prepareDownloadQr();
