import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Mic, Square, RotateCcw, UploadCloud, CheckCircle2, Volume2, Loader2 } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function VoiceRecorder({ onVoiceRecorded, initialVoice = null }) {
  const { lang, t } = useLanguage();
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(initialVoice?.audioUrl || null);
  const [transcript, setTranscript] = useState(initialVoice?.transcript || null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const mediaRecorderRef = useRef(null);
  const timerRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    setErrorMsg(null);
    setAudioBlob(null);
    setAudioUrl(null);
    setTranscript(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const localUrl = URL.createObjectURL(blob);
        setAudioUrl(localUrl);

        // Stop all tracks to release mic
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start(250); // collect chunks every 250ms
      setIsRecording(true);
      setRecordSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => {
          if (prev >= 59) {
            stopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.error('[VoiceRecorder Error]', err);
      setErrorMsg('Microphone access denied or unavailable: ' + err.message);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);
  };

  const handleUploadAndTranscribe = async () => {
    if (!audioBlob) return;
    setUploading(true);
    setErrorMsg(null);

    const formData = new FormData();
    formData.append('audio', audioBlob, `voice_note_${Date.now()}.webm`);
    formData.append('language', lang);

    try {
      const res = await apiRequest('/api/requests/upload-audio', {
        method: 'POST',
        body: formData
      });

      setTranscript(res.transcript);
      if (onVoiceRecorded) {
        onVoiceRecorded({
          audioUrl: res.audioUrl,
          transcript: res.transcript
        });
      }
    } catch (err) {
      console.error('[Upload Voice Error]', err);
      // If offline, provide offline placeholder transcript
      if (err.isOffline) {
        const offlineNote = `[Offline Voice Note: ${recordSeconds}s audio attached - will transcribe on sync]`;
        setTranscript(offlineNote);
        if (onVoiceRecorded) {
          onVoiceRecorded({
            audioUrl: null,
            transcript: offlineNote,
            blob: audioBlob
          });
        }
      } else {
        setErrorMsg('Failed to process voice note: ' + err.message);
      }
    } finally {
      setUploading(false);
    }
  };

  const resetRecording = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    setTranscript(null);
    setRecordSeconds(0);
    setErrorMsg(null);
  };

  return (
    <div className="w-full bg-slate-800/60 border border-slate-700/80 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-red-400" />
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            {t('voiceNoteTitle')}
          </span>
        </div>
        {isRecording && (
          <span className="text-xs font-mono font-bold text-red-400 bg-red-950/80 border border-red-800 px-2.5 py-0.5 rounded-full animate-pulse">
            00:{recordSeconds < 10 ? `0${recordSeconds}` : recordSeconds} / 01:00
          </span>
        )}
      </div>

      {errorMsg && (
        <div className="text-xs text-red-400 bg-red-950/40 p-2 rounded mb-3 border border-red-900/60">
          {errorMsg}
        </div>
      )}

      {/* State 1: Ready to Record or Recording */}
      {!audioBlob && (
        <div className="flex flex-col items-center py-3">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="flex items-center gap-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm active:scale-95 transition"
            >
              <Mic className="w-4 h-4 text-red-400" />
              <span>{t('recordVoice')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="flex items-center gap-2.5 bg-red-700 hover:bg-red-600 text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm animate-pulse active:scale-95 transition shadow-lg shadow-red-950"
            >
              <Square className="w-4 h-4 text-white fill-current" />
              <span>{t('stopRecord')}</span>
            </button>
          )}
        </div>
      )}

      {/* State 2: Preview & Upload */}
      {audioBlob && (
        <div className="space-y-3">
          <audio controls src={audioUrl} className="w-full h-10 rounded" />

          <div className="flex items-center gap-2">
            {!transcript ? (
              <button
                type="button"
                onClick={handleUploadAndTranscribe}
                disabled={uploading}
                className="flex-1 flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-bold py-2 rounded-lg transition"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t('voiceTranscribing')}</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    <span>{t('uploadVoice')}</span>
                  </>
                )}
              </button>
            ) : (
              <div className="flex-1 flex items-center gap-1.5 text-xs text-emerald-400 font-bold bg-emerald-950/40 p-2 rounded border border-emerald-900/60">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Voice attached</span>
              </div>
            )}

            <button
              type="button"
              onClick={resetRecording}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
              title={t('reRecord')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Transcript Card */}
      {transcript && (
        <div className="mt-3 bg-slate-900/80 p-3 rounded-lg border border-slate-800 text-xs">
          <span className="font-bold text-slate-400 block mb-1">
            {t('transcriptLabel')}
          </span>
          <p className="text-slate-200 italic leading-relaxed">"{transcript}"</p>
        </div>
      )}
    </div>
  );
}
