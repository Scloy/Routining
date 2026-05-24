export interface SpeechToTextResult {
  transcript: string;
  confidence?: number;
}

export interface SpeechToTextProvider {
  isSupported: () => boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<SpeechToTextResult>;
  cancelRecording: () => Promise<void>;
}

export class WebSpeechProvider implements SpeechToTextProvider {
  private recognition: any = null;
  private transcript: string = '';
  private resolvePromise: ((value: SpeechToTextResult) => void) | null = null;
  private rejectPromise: ((reason: any) => void) | null = null;

  isSupported(): boolean {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    return !!SpeechRecognition;
  }

  startRecording(): Promise<void> {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return Promise.reject(new Error("Web Speech API não é suportada neste navegador."));
    }

    this.transcript = '';
    this.recognition = new SpeechRecognition();
    this.recognition.lang = 'pt-BR';
    this.recognition.interimResults = false;
    this.recognition.maxAlternatives = 1;
    this.recognition.continuous = true;

    this.recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          this.transcript += event.results[i][0].transcript + ' ';
        }
      }
    };

    this.recognition.onerror = (event: any) => {
      console.error("Speech Recognition Error:", event.error);
      // 'no-speech' is a common non-fatal error when user doesn't say anything
      if (event.error !== 'no-speech' && this.rejectPromise) {
        this.rejectPromise(new Error(`Erro de áudio: ${event.error}`));
      }
    };

    this.recognition.onend = () => {
      if (this.resolvePromise) {
        this.resolvePromise({
          transcript: this.transcript.trim(),
          confidence: 0.85,
        });
        // Clear references
        this.resolvePromise = null;
        this.rejectPromise = null;
      }
    };

    try {
      this.recognition.start();
      return Promise.resolve();
    } catch (e: any) {
      return Promise.reject(e);
    }
  }

  stopRecording(): Promise<SpeechToTextResult> {
    return new Promise((resolve, reject) => {
      if (!this.recognition) {
        reject(new Error("Gravação não foi iniciada."));
        return;
      }
      this.resolvePromise = resolve;
      this.rejectPromise = reject;
      try {
        this.recognition.stop();
      } catch (e) {
        reject(e);
      }
    });
  }

  cancelRecording(): Promise<void> {
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch (e) {
        console.error("Error aborting recognition:", e);
      }
    }
    this.recognition = null;
    this.resolvePromise = null;
    this.rejectPromise = null;
    return Promise.resolve();
  }
}

export class MockSpeechProvider implements SpeechToTextProvider {
  private isRecording = false;

  isSupported(): boolean {
    return true; // Mock is always supported
  }

  startRecording(): Promise<void> {
    this.isRecording = true;
    return Promise.resolve();
  }

  stopRecording(): Promise<SpeechToTextResult> {
    this.isRecording = false;
    // Ask user for mock text or return a standard test transcript
    const sampleCommands = [
      "criar rotina de estudo das 8 às 10 de segunda a sexta",
      "todo dia às 7 da manhã caminhar 30 minutos",
      "rotina de leitura às 22h de segunda a quinta",
      "trabalho das 9h às 18h de segunda a sexta"
    ];
    const randomIndex = Math.floor(Math.random() * sampleCommands.length);
    const mockText = prompt(
      "Digite o comando de voz simulado (em português):",
      sampleCommands[randomIndex]
    );

    if (mockText === null) {
      return Promise.reject(new Error("Gravação cancelada."));
    }

    return Promise.resolve({
      transcript: mockText || sampleCommands[randomIndex],
      confidence: 1.0,
    });
  }

  cancelRecording(): Promise<void> {
    this.isRecording = false;
    return Promise.resolve();
  }
}
