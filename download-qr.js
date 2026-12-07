const downloadParams = new URLSearchParams(window.location.search);
const downloadText = downloadParams.get('text');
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

  downloadContent.textContent = downloadText;
  const bytes = [...new TextEncoder().encode(downloadText)];
  const capacityIndex = [19, 34, 55, 80, 108].findIndex((capacity) => bytes.length <= capacity - 2);
  if (capacityIndex === -1) {
    downloadMessage.textContent = 'This text is too long for the QR image.';
    downloadMessage.classList.add('invalid');
    downloadPngButton.disabled = true;
    return;
  }

  const matrix = window.QRCodeGenerator.makeQrMatrix(bytes, capacityIndex + 1);
  window.QRCodeGenerator.renderQr(matrix, downloadText, downloadSvg);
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
    const moduleCount = Number(downloadSvg.getAttribute('width'));
    const scale = 16;
    const canvas = document.createElement('canvas');
    canvas.width = moduleCount * scale;
    canvas.height = moduleCount * scale;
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
      link.download = 'qr-code.png';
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
