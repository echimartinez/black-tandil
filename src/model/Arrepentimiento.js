import mongoose from 'mongoose';

// Solicitudes del Botón de arrepentimiento (Ley 24.240 art. 34 / Disp. 954/2025)
const ArrepentimientoSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, default: '' },
  orderRef: { type: String, default: '' },
  comment: { type: String, default: '' },
  status: { type: String, enum: ['recibida', 'en_proceso', 'resuelta'], default: 'recibida' },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Arrepentimiento || mongoose.model('Arrepentimiento', ArrepentimientoSchema);
