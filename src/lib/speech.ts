export interface SpeechSpeakOptions {
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakChinese(text: string, options: SpeechSpeakOptions = {}): boolean {
  if (!isSpeechSupported()) {
    options.onError?.('当前浏览器暂不支持语音播报，建议在手机系统浏览器或支付宝客户端体验。');
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = options.rate ?? 0.88;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const zhVoice =
      voices.find((v) => v.lang.toLowerCase().includes('zh-cn')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) {
      utterance.voice = zhVoice;
    }

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => {
      options.onEnd?.();
      options.onError?.('语音播报已中断或设备处于静音限制，请检查媒体音量后重试。');
    };

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onError?.('语音播报初始化失败，请稍后重试。');
    return false;
  }
}
