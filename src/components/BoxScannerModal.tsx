import { useState, type ChangeEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  ScanLine,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  DRUG_MAP,
  SIMULATED_BOX_SAMPLES,
  type SimulatedBoxSample,
} from '../data/drugs';

interface BoxScannerModalProps {
  open: boolean;
  onClose: () => void;
  onConfirmDrugs: (drugIds: string[]) => void;
}

export function BoxScannerModal({
  open,
  onClose,
  onConfirmDrugs,
}: BoxScannerModalProps) {
  const [scanningSample, setScanningSample] =
    useState<SimulatedBoxSample | null>(null);
  const [scannedResult, setScannedResult] = useState<SimulatedBoxSample | null>(
    null,
  );
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(
    null,
  );
  const [uploadedCandidateIds, setUploadedCandidateIds] = useState<string[]>([
    '999-ganmaoling',
    'cefuroxime',
  ]);

  if (!open) return null;

  const startSampleScan = (sample: SimulatedBoxSample) => {
    setUploadedPreviewUrl(null);
    setScannedResult(null);
    setScanningSample(sample);
    window.setTimeout(() => {
      setScanningSample(null);
      setScannedResult(sample);
    }, 750);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setScannedResult(null);
    setScanningSample(null);
    setUploadedPreviewUrl(url);

    // Heuristic filename match if user named their file with a drug keyword
    const nameLower = file.name.toLowerCase();
    const matched: string[] = [];
    if (nameLower.includes('999') || nameLower.includes('ganmao')) {
      matched.push('999-ganmaoling');
    }
    if (nameLower.includes('tylenol') || nameLower.includes('tainuo')) {
      matched.push('tylenol');
    }
    if (nameLower.includes('cefo') || nameLower.includes('toubao')) {
      matched.push('cefuroxime');
    }
    if (nameLower.includes('ibuprofen') || nameLower.includes('buluofen')) {
      matched.push('ibuprofen');
    }
    setUploadedCandidateIds(
      matched.length > 0 ? matched : ['999-ganmaoling', 'tylenol'],
    );
  };

  const toggleUploadedCandidate = (id: string) => {
    setUploadedCandidateIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleClose = () => {
    setScanningSample(null);
    setScannedResult(null);
    setUploadedPreviewUrl(null);
    onClose();
  };

  const handleApplyIds = (ids: string[]) => {
    if (ids.length === 0) return;
    onConfirmDrugs(ids);
    handleClose();
  };

  const QUICK_VERIFY_POOL = [
    '999-ganmaoling',
    'tylenol',
    'ibuprofen',
    'cefuroxime',
    'huoxiang_water',
    'amlodipine',
    'aspirin',
    'smecta',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="拍药盒快速识别"
    >
      <div className="w-full max-w-[430px] rounded-t-3xl sm:rounded-3xl bg-[#FAFAF7] shadow-2xl border border-[#E6E3DA] max-h-[88dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E6E3DA] bg-white px-4 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ECF7F4] text-[#0D7C66]">
              <Camera className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#1A2420]">
                拍药盒识别（极速录药）
              </h2>
              <p className="text-[11px] text-[#5F6C67]">
                支持实拍样片一键模拟识别，或上传手机药盒照片核对
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="关闭弹窗"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F0E9] text-[#4C5954] hover:bg-[#E7E4DC] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto app-scroll p-4 space-y-4">
          {/* Scanning viewfinder state */}
          {scanningSample && (
            <div className="relative overflow-hidden rounded-2xl border-2 border-[#0D7C66] bg-[#0F241E] p-5 text-white">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#2DD4BF]/35 to-transparent animate-scan-beam" />
              <div className="flex items-center gap-2 text-[#5EEAD4] text-xs font-semibold mb-2">
                <ScanLine className="h-4 w-4 animate-pulse" />
                <span>正在提取药盒「国药准字」与背面成分表...</span>
              </div>
              <p className="text-sm font-bold">{scanningSample.label}</p>
              <p className="mt-1 text-xs text-white/75">
                {scanningSample.sceneDesc}
              </p>
            </div>
          )}

          {/* Completed OCR result state */}
          {scannedResult && (
            <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 space-y-3">
              <div className="flex items-center gap-2 text-[#047857] text-sm font-bold">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
                <span>
                  成功识别 {scannedResult.detectedDrugIds.length} 种药品成分
                </span>
              </div>
              <div className="space-y-1.5 rounded-xl bg-white/90 p-2.5 border border-[#D1FAE5]">
                {scannedResult.ocrPreviewLines.map((line) => (
                  <p
                    key={line}
                    className="text-[11px] leading-relaxed text-[#244238] font-mono"
                  >
                    {line}
                  </p>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {scannedResult.detectedDrugIds.map((id) => (
                  <span
                    key={id}
                    className="rounded-lg bg-[#0D7C66] px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    {DRUG_MAP[id]?.brandName}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleApplyIds(scannedResult.detectedDrugIds)}
                className="w-full rounded-xl bg-[#0D7C66] py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#095E4D] active:scale-[0.99] transition cursor-pointer"
              >
                加入冲突雷达立即排查
              </button>
            </div>
          )}

          {/* Custom uploaded photo preview */}
          {uploadedPreviewUrl && (
            <div className="rounded-2xl border border-[#D7E8E2] bg-white p-3.5 space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={uploadedPreviewUrl}
                  alt="上传的药盒预览"
                  className="h-16 w-16 rounded-xl object-cover border border-[#E6E3DA] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0D7C66] flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" />
                    照片已载入（纯本地预览不上传隐私）
                  </p>
                  <p className="text-[11px] text-[#5B6863] mt-0.5">
                    离线模式下请勾确认照片中的药盒，接入视觉大模型可自动全量识别：
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_VERIFY_POOL.map((id) => {
                  const selected = uploadedCandidateIds.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleUploadedCandidate(id)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                        selected
                          ? 'border-[#0D7C66] bg-[#ECF7F4] text-[#0D7C66] font-semibold'
                          : 'border-[#E2DFD6] bg-[#FAFAF7] text-[#4C5954]'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {DRUG_MAP[id]?.brandName.split('（')[0]}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={uploadedCandidateIds.length === 0}
                onClick={() => handleApplyIds(uploadedCandidateIds)}
                className="w-full rounded-xl bg-[#0D7C66] py-2.5 text-sm font-bold text-white disabled:opacity-40 cursor-pointer"
              >
                确认加入已选 {uploadedCandidateIds.length} 种药品
              </button>
            </div>
          )}

          {/* Sample medicine boxes */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#42524C]">
              点选真实家庭药盒样片（1秒体验 OCR 成分提取）
            </p>
            <div className="space-y-2">
              {SIMULATED_BOX_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => startSampleScan(sample)}
                  className="w-full text-left rounded-2xl border border-[#E6E3DA] bg-white p-3.5 hover:border-[#0D7C66]/60 hover:bg-[#F7FCF9] transition active:scale-[0.99] cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-[#1A2420]">
                      {sample.label}
                    </span>
                    <span className="rounded-full bg-[#ECF7F4] px-2 py-0.5 text-[11px] font-semibold text-[#0D7C66] shrink-0">
                      模拟扫描
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#5E6B66]">
                    {sample.sceneDesc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Local photo upload CTA */}
          <label className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-[#0D7C66]/50 bg-[#ECF7F4]/60 px-4 py-3 text-xs font-semibold text-[#0D7C66] hover:bg-[#ECF7F4] transition cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>从手机相册选择 / 拍摄药盒照片（本地核对）</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
