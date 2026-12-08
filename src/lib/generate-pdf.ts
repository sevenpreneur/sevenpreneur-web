import jsPDF from "jspdf";

const CERTIFICATE_CANVAS_URL =
  "https://tskubmriuclmbcfmaiur.supabase.co/storage/v1/object/public/sevenpreneur/certificate_canvas.png";

interface GenerateCohortCertificateParams {
  fullName: string;
  cohortName: string;
}

// JPEG at ~212 DPI keeps each PDF ~450 KB; jsPDF embeds PNGs as raw pixels (~25 MB).
const CERTIFICATE_JPEG_QUALITY = 0.75;
const CERTIFICATE_MAX_WIDTH = 2480;

interface CertificateCanvas {
  dataUrl: string;
  width: number;
  height: number;
}

let canvasPromise: Promise<CertificateCanvas> | null = null;

async function loadCertificateCanvas(): Promise<CertificateCanvas> {
  const response = await fetch(CERTIFICATE_CANVAS_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch certificate canvas: ${response.status}`);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to load certificate canvas"));
      el.src = objectUrl;
    });
    const scale = Math.min(1, CERTIFICATE_MAX_WIDTH / img.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context is not available");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return {
      dataUrl: canvas.toDataURL("image/jpeg", CERTIFICATE_JPEG_QUALITY),
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function getCertificateCanvas(): Promise<CertificateCanvas> {
  if (!canvasPromise) {
    canvasPromise = loadCertificateCanvas().catch((err) => {
      canvasPromise = null;
      throw err;
    });
  }
  return canvasPromise;
}

export async function generateCohortCertificate(
  params: GenerateCohortCertificateParams
): Promise<Blob> {
  const {
    dataUrl,
    width: imgW,
    height: imgH,
  } = await getCertificateCanvas();

  // PDF size = A4 landscape width, height scaled to canvas aspect ratio
  const pageWidth = 297;
  const pageHeight = (imgH / imgW) * pageWidth;

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [pageWidth, pageHeight],
    compress: true,
  });

  doc.addImage(dataUrl, "JPEG", 0, 0, pageWidth, pageHeight);

  // Full name — centered above the name underline (around 50% vertical).
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 30, 60);
  const maxNameWidth = pageWidth * 0.7;
  let nameFontSize = 36;
  const minNameFontSize = 18;
  doc.setFontSize(nameFontSize);
  while (
    doc.getTextWidth(params.fullName) > maxNameWidth &&
    nameFontSize > minNameFontSize
  ) {
    nameFontSize -= 1;
    doc.setFontSize(nameFontSize);
  }
  doc.text(params.fullName, pageWidth / 2, pageHeight * 0.5 + 7, {
    align: "center",
  });

  // Completion paragraph — centered below the name underline
  const paragraph = `For successfully completing the ${params.cohortName}, demonstrating commitment, perseverance, and excellence in entrepreneurial learning and practice.`;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(60, 60, 60);
  const wrapped = doc.splitTextToSize(paragraph, pageWidth * 0.6);
  doc.text(wrapped, pageWidth / 2, pageHeight * 0.6 + 3, { align: "center" });

  return doc.output("blob");
}
