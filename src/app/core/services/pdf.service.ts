import { Injectable, signal } from '@angular/core';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * PDF generation options
 */
export interface PdfOptions {
  /** Output filename (without .pdf extension) */
  filename?: string;

  /** Paper format (default: a4) */
  format?: 'a4' | 'letter';

  /** Paper orientation (default: portrait) */
  orientation?: 'portrait' | 'landscape';

  /** Scale factor for rendering (default: 2 for print quality) */
  scale?: number;

  /** Whether to use CORS for cross-origin images */
  useCORS?: boolean;

  /** Whether to add watermark (for free users) */
  addWatermark?: boolean;

  /** Watermark text (default: 'Taskido - Version gratuite') */
  watermarkText?: string;
}

/** Default PDF options */
const DEFAULT_OPTIONS: Required<PdfOptions> = {
  filename: 'fiche',
  format: 'a4',
  orientation: 'portrait',
  scale: 2,
  useCORS: true,
  addWatermark: false,
  watermarkText: 'Taskido - Version gratuite'
};

/**
 * PDF Service for generating downloadable PDFs from HTML elements
 * Uses jsPDF for PDF creation and html2canvas for HTML to canvas conversion
 * Provides methods for direct download and blob generation (for storage upload)
 */
@Injectable({ providedIn: 'root' })
export class PdfService {
  /** Loading state for PDF generation */
  private loadingSignal = signal<boolean>(false);

  /** Error message from last PDF operation */
  private errorSignal = signal<string | null>(null);

  /** Public readonly signals */
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  /**
   * Generate and download a PDF from an HTML element
   * @param element HTML element to convert to PDF
   * @param options PDF generation options
   */
  async generatePdf(element: HTMLElement, options?: PdfOptions): Promise<void> {
    const mergedOptions = { ...DEFAULT_OPTIONS, ...options };
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const pdf = await this.createPdf(element, mergedOptions);
      pdf.save(`${mergedOptions.filename}.pdf`);
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Generate a PDF blob from an HTML element (for Firebase Storage upload)
   * @param element HTML element to convert to PDF
   * @param options PDF generation options
   * @returns PDF as Blob
   */
  async generatePdfBlob(element: HTMLElement, options?: PdfOptions): Promise<Blob> {
    const mergedOptions = { ...DEFAULT_OPTIONS, ...options };
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const pdf = await this.createPdf(element, mergedOptions);
      return pdf.output('blob');
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Generate a PDF data URL from an HTML element
   * @param element HTML element to convert to PDF
   * @param options PDF generation options
   * @returns PDF as data URL string
   */
  async generatePdfDataUrl(element: HTMLElement, options?: PdfOptions): Promise<string> {
    const mergedOptions = { ...DEFAULT_OPTIONS, ...options };
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const pdf = await this.createPdf(element, mergedOptions);
      return pdf.output('dataurlstring');
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Generate PDF with separate exercise and answer sheets
   * @param exerciseElement HTML element containing exercises
   * @param answerElement HTML element containing answers
   * @param options PDF generation options
   */
  async generateFicheWithAnswers(
    exerciseElement: HTMLElement,
    answerElement: HTMLElement,
    options?: PdfOptions
  ): Promise<void> {
    const mergedOptions = { ...DEFAULT_OPTIONS, ...options };
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      // Generate exercise PDF
      const exercisePdf = await this.createPdf(exerciseElement, mergedOptions);
      exercisePdf.save(`${mergedOptions.filename}-exercices.pdf`);

      // Generate answer PDF (corrigé)
      const answerPdf = await this.createPdf(answerElement, {
        ...mergedOptions,
        addWatermark: false // No watermark on answers
      });
      answerPdf.save(`${mergedOptions.filename}-corrige.pdf`);
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Clear any existing error
   */
  clearError(): void {
    this.errorSignal.set(null);
  }

  /**
   * Create a jsPDF document from an HTML element
   * @param element HTML element to convert
   * @param options Merged PDF options
   * @returns jsPDF document
   */
  private async createPdf(element: HTMLElement, options: Required<PdfOptions>): Promise<jsPDF> {
    // Convert HTML element to canvas with high resolution
    const canvas = await html2canvas(element, {
      scale: options.scale,
      useCORS: options.useCORS,
      logging: false,
      allowTaint: false,
      backgroundColor: '#ffffff'
    });

    const imgData = canvas.toDataURL('image/png');

    // Create PDF document
    const pdf = new jsPDF({
      orientation: options.orientation === 'landscape' ? 'l' : 'p',
      unit: 'mm',
      format: options.format
    });

    // Get page dimensions
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Calculate image dimensions to fit page
    const imgProps = pdf.getImageProperties(imgData);
    const imgWidth = pageWidth;
    const imgHeight = (imgProps.height * pageWidth) / imgProps.width;

    // Handle multi-page content
    if (imgHeight <= pageHeight) {
      // Single page - content fits
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    } else {
      // Multi-page - split content across pages
      let yPosition = 0;
      let remainingHeight = imgHeight;
      let pageNumber = 0;

      while (remainingHeight > 0) {
        if (pageNumber > 0) {
          pdf.addPage();
        }

        // Calculate the portion of the image to show on this page
        const sourceY = (yPosition * imgProps.width) / pageWidth;
        const sourceHeight = Math.min(
          (pageHeight * imgProps.width) / pageWidth,
          imgProps.height - sourceY
        );

        // Create a temporary canvas for this page portion
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = imgProps.width;
        pageCanvas.height = sourceHeight;
        const ctx = pageCanvas.getContext('2d');

        if (ctx) {
          // Draw the portion of the original canvas
          const img = new Image();
          img.src = imgData;
          await new Promise<void>((resolve) => {
            img.onload = () => {
              ctx.drawImage(
                img,
                0, sourceY, imgProps.width, sourceHeight,
                0, 0, imgProps.width, sourceHeight
              );
              resolve();
            };
          });

          const pageImgData = pageCanvas.toDataURL('image/png');
          const pageImgHeight = (sourceHeight * pageWidth) / imgProps.width;
          pdf.addImage(pageImgData, 'PNG', 0, 0, imgWidth, pageImgHeight);
        }

        yPosition += pageHeight;
        remainingHeight -= pageHeight;
        pageNumber++;
      }
    }

    // Add watermark if required
    if (options.addWatermark) {
      this.addWatermark(pdf, options.watermarkText);
    }

    return pdf;
  }

  /**
   * Add watermark to all pages of the PDF
   * @param pdf jsPDF document
   * @param text Watermark text
   */
  private addWatermark(pdf: jsPDF, text: string): void {
    const pageCount = pdf.getNumberOfPages();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    for (let i = 1; i <= pageCount; i++) {
      pdf.setPage(i);

      // Set watermark style
      pdf.setFontSize(12);
      pdf.setTextColor(180, 180, 180); // Light gray

      // Position watermark at bottom center
      const textWidth = pdf.getTextWidth(text);
      const x = (pageWidth - textWidth) / 2;
      const y = pageHeight - 10;

      pdf.text(text, x, y);
    }
  }

  /**
   * Convert errors to user-friendly messages (French)
   */
  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      // Check for common html2canvas errors
      if (error.message.includes('tainted') || error.message.includes('cross-origin')) {
        return 'Impossible de générer le PDF : certaines images ne peuvent pas être incluses.';
      }
      if (error.message.includes('memory') || error.message.includes('allocation')) {
        return 'Contenu trop volumineux pour la génération PDF. Essayez avec moins d\'exercices.';
      }
    }
    return 'Erreur lors de la génération du PDF. Veuillez réessayer.';
  }
}
