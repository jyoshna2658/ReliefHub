/**
 * Speech-to-Text Adapter Interface & Mock Implementation
 * 
 * Replace with OpenAI Whisper or Google Cloud Speech-to-Text when production keys are available.
 */

class SpeechToTextAdapter {
  /**
   * Transcribe audio buffer or audio file
   * @param {Object} options
   * @param {Buffer} options.buffer
   * @param {string} options.mimetype
   * @param {string} [options.languageHint] - 'en' or 'ta'
   * @returns {Promise<{ transcript: string, confidence: number, language: string }>}
   */
  async transcribe({ buffer, mimetype, languageHint = 'en' }) {
    // Simulated speech recognition latency (100ms)
    await new Promise(resolve => setTimeout(resolve, 100));

    // Realistic disaster emergency voice note transcripts
    const sampleEnglishTranscripts = [
      "We are stranded on the first floor near Velachery railway station. Water is at 4 feet and rising. Please send a rescue boat, 4 people here including my grandmother.",
      "Urgent medical help needed. Diabetic patient without insulin, water entered house in Tambaram West, 5 people.",
      "No drinking water or food for the past 24 hours. Adyar river bank area. Total 6 people including 2 children.",
      "Roof collapsed partially due to storm winds. Safe on terrace for now, need evacuation.",
      "Emergency SOS! Water level up to waist level. Pregnant woman in 8th month requires immediate assistance."
    ];

    const sampleTamilTranscripts = [
      "வேளச்சேரி பகுதியில் தண்ணீர் 4 அடி உயர்ந்துவிட்டது. பாட்டி மற்றும் குழந்தைகள் உள்ளனர். உடனடியாக படகு உதவி தேவை.",
      "தாம்பரம் பகுதியில் குடிநீர் மற்றும் உணவு இல்லை. 5 பேர் தவித்து வருகிறோம்.",
      "அடையாறு கரையோரம் வீடு முழுவதும் வெள்ளம் சூழ்ந்துள்ளது. உடனடியாக மருத்துவ உதவி தேவைப்படுகிறது."
    ];

    const isTamil = languageHint === 'ta';
    const transcriptList = isTamil ? sampleTamilTranscripts : sampleEnglishTranscripts;
    const selectedTranscript = transcriptList[Math.floor(Math.random() * transcriptList.length)];

    return {
      transcript: selectedTranscript,
      confidence: 0.94,
      language: isTamil ? 'ta-IN' : 'en-IN'
    };
  }
}

const speechToTextAdapter = new SpeechToTextAdapter();

module.exports = {
  speechToTextAdapter,
  SpeechToTextAdapter
};
