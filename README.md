# ✍️ AirScript

**AirScript** is a premium, AI-powered assistive communication platform designed to empower individuals with speech impairments. By leveraging advanced computer vision and machine learning, AirScript translates "air-gestured" handwriting into digital text and real-time speech, enabling seamless communication through natural movement.

---

## ✨ Key Features

- **🧠 Gesture-to-Speech Engine**: Real-time translation of air-drawn characters into high-quality synthesized speech.
- **🙌 Precise Hand Tracking**: Powered by MediaPipe for robust detection of pointing and palm gestures.
- **🖋️ Intelligent Handwriting Recognition**: Processes multi-stroke characters with a specialized OCR pipeline optimized for spatial handwriting.
- **🎨 Premium Aero-Clay UI**: A visually stunning interface featuring glassmorphism effects and modern claymorphism design language.
- **🔊 Multi-Stroke Support**: Intuitively handles complex characters by distinguishing between "pen-down" (pointing) and "pen-up" gestures.
- **⚡ Low Latency**: Optimized for real-time interaction with minimal processing overhead.

---

## 🛠️ Tech Stack

- **Framework**: [React.js](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Vision Engine**: [MediaPipe Hand Landmarker](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker)
- **OCR Logic**: Custom integration with Vision models (via Gemini/Tesseract)
- **Speech Synthesis**: Web Speech API
- **Styling**: Vanilla CSS (Custom Claymorphism & Glassmorphism system)

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18.0.0 or higher)
- A modern web browser with camera access permissions

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/airscript.git
   cd airscript
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open in Browser**
   Navigate to `http://localhost:5173` (or the port specified in your terminal).

---

## 🧤 How to Use

1. **Prepare**: Ensure your room is well-lit and your camera is positioned to see your hands clearly.
2. **Write**: Extend only your **index finger** to start writing in the air. Lift your hand or tuck your finger to finish a stroke.
3. **Erase**: Show an **open palm** to the camera for one second to clear the canvas.
4. **Speak**: Click the **"Translate & Speak"** button once you've finished writing your word or sentence.
5. **Repeat**: Use the "Repeat" button to replay the speech output.

---

## 🏥 Purpose & Impact

AirScript was developed for a college project focused on **Assistive Technology**. Our goal is to bridge the communication gap for individuals who are speech-impaired or have motor control challenges that make traditional typing difficult. By turning simple air gestures into a voice, we aim to restore a sense of agency and expression to our users.

---

## 🛣️ Roadmap

- [ ] **Multi-language Support**: Integration for diverse language OCR and TTS voices.
- [ ] **Predictive Text**: Suggesting words based on the first few air-written characters.
- [ ] **Mobile App**: Dedicated Android/iOS client for on-the-go communication.
- [ ] **Custom Vocab**: User-defined shortcuts for common phrases (e.g., "Thank you").

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

*Made with ❤️ for a more inclusive world.*
