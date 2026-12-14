// Verified Unsplash high-resolution fitness & gym photography URLs
// Paired with a styled local SVG fallback helper for offline resilience

export const GYM_MEDIA = {
  heroBg:
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1800&q=85',
  aboutBg:
    'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1400&q=80',
  // Trainers
  trainer1:
    'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=900&q=80',
  trainer2:
    'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=900&q=80',
  trainer3:
    'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=900&q=80',
  trainer4:
    'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80',
  // Programs & Gallery
  weightTraining:
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1000&q=80',
  strengthTraining:
    'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1000&q=80',
  cardioTraining:
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1000&q=80',
  weightLoss:
    'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1000&q=80',
  muscleBuilding:
    'https://images.unsplash.com/photo-1526403223670-2aa44aaface2?auto=format&fit=crop&w=1000&q=80',
  personalTraining:
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1000&q=80',
  crossTraining:
    'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=1000&q=80',
  functionalFitness:
    'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=1000&q=80',
  barbellDark:
    'https://images.unsplash.com/photo-1583187856683-dddad0e87f79?auto=format&fit=crop&w=1200&q=80',
  heavyLift:
    'https://images.unsplash.com/photo-1549476464-373922119b38?auto=format&fit=crop&w=1200&q=80',
  dumbbellRack:
    'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1200&q=80',
  athletePortrait:
    'https://images.unsplash.com/photo-1458312732998-763933ed4896?auto=format&fit=crop&w=900&q=80',
};

export function createFallbackPosterDataUri(label: string): string {
  const safeLabel = label.replace(/[<>&"']/g, '').slice(0, 32);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0b0c10"/>
        <stop offset="100%" stop-color="#171923"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#bg)"/>
    <circle cx="400" cy="260" r="120" fill="none" stroke="#39FF14" stroke-opacity="0.28" stroke-width="2"/>
    <text x="400" y="255" text-anchor="middle" fill="#39FF14" font-family="Arial,sans-serif" font-weight="800" font-size="22" letter-spacing="4">IRON FORCE</text>
    <text x="400" y="290" text-anchor="middle" fill="#e5e7eb" font-family="Arial,sans-serif" font-weight="600" font-size="16">${safeLabel}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
