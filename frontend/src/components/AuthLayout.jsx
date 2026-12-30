import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/* ─── High-Fidelity Vector Illustrations Matching Adobe Express Poster ─── */

// 1. Top-Right: Continuous Line-Art Sketch of Business Meeting
const MeetingSketch = () => (
  <svg
    className="adobe-meeting-sketch"
    viewBox="0 0 320 160"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {/* Oval conference table */}
    <ellipse cx="160" cy="108" rx="100" ry="22" strokeWidth="1.8" opacity="0.85" />
    <ellipse cx="160" cy="112" rx="88" ry="16" strokeWidth="1" strokeDasharray="4 4" opacity="0.4" />
    
    {/* Papers & Coffee on table */}
    <rect x="142" y="98" width="20" height="14" rx="2" transform="rotate(-6 142 98)" strokeWidth="1.4" opacity="0.8" />
    <rect x="170" y="100" width="18" height="13" rx="1.5" transform="rotate(8 170 100)" strokeWidth="1.4" opacity="0.8" />
    <circle cx="124" cy="106" r="4" strokeWidth="1.4" opacity="0.75" />
    <circle cx="202" cy="104" r="4" strokeWidth="1.4" opacity="0.75" />

    {/* Person 1 (Left, seated profile facing right) */}
    <circle cx="68" cy="54" r="11" strokeWidth="1.8" />
    <path d="M60 48c2-6 8-8 14-6 4 1 6 5 5 9" strokeWidth="1.5" />
    <path d="M68 65c-10 6-16 16-16 28v14h30" strokeWidth="1.8" />
    <path d="M78 72c10 4 22 10 34 10h12" strokeWidth="1.8" />
    <path d="M50 76v32M46 108h12" strokeWidth="1.5" opacity="0.6" />

    {/* Person 2 (Center Left, leaning forward actively speaking) */}
    <circle cx="118" cy="52" r="11" strokeWidth="1.8" />
    <path d="M110 46c3-6 9-8 15-5 4 2 5 6 4 10" strokeWidth="1.5" />
    <path d="M118 63c-8 6-14 16-14 28v12h22" strokeWidth="1.8" />
    <path d="M124 70c6 6 14 14 26 22l14 8" strokeWidth="1.8" />

    {/* Person 3 (Center Right, looking down at documents) */}
    <circle cx="202" cy="50" r="11" strokeWidth="1.8" />
    <path d="M194 44c4-5 11-7 16-3 4 2 5 7 4 11" strokeWidth="1.5" />
    <path d="M202 61c8 6 14 15 16 28v14h-26" strokeWidth="1.8" />
    <path d="M198 72l-16 14-8 12" strokeWidth="1.8" />

    {/* Person 4 (Right, seated facing left) */}
    <circle cx="252" cy="54" r="11" strokeWidth="1.8" />
    <path d="M256 48c-2-6-8-8-14-6-4 1-6 5-5 9" strokeWidth="1.5" />
    <path d="M252 65c10 6 16 16 16 28v14h-30" strokeWidth="1.8" />
    <path d="M242 72c-10 4-22 10-34 10h-12" strokeWidth="1.8" />
    <path d="M270 76v32M266 108h12" strokeWidth="1.5" opacity="0.6" />
  </svg>
);

// 2. High-Fidelity Isometric Workstation (Desk with monitor & keyboard)
const IsometricWorkstation = ({ className, screenColor = '#4EA8DE' }) => (
  <svg
    className={`adobe-iso-workstation ${className || ''}`}
    viewBox="0 0 160 135"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Shadow beneath desk */}
    <ellipse cx="80" cy="116" rx="60" ry="14" fill="#000000" opacity="0.08" />

    {/* Desk Top */}
    <polygon points="80,24 148,52 80,80 12,52" fill="#F8F6F0" stroke="#252A42" strokeWidth="2.2" strokeLinejoin="round" />
    {/* Desk edge front-left */}
    <polygon points="12,52 80,80 80,88 12,60" fill="#DDD7C8" stroke="#252A42" strokeWidth="2.2" strokeLinejoin="round" />
    {/* Desk edge front-right */}
    <polygon points="80,80 148,52 148,60 80,88" fill="#C8C0AF" stroke="#252A42" strokeWidth="2.2" strokeLinejoin="round" />

    {/* Legs */}
    <line x1="20" y1="60" x2="20" y2="108" stroke="#252A42" strokeWidth="2.8" strokeLinecap="round" />
    <line x1="140" y1="60" x2="140" y2="108" stroke="#252A42" strokeWidth="2.8" strokeLinecap="round" />
    <line x1="80" y1="88" x2="80" y2="122" stroke="#252A42" strokeWidth="2.8" strokeLinecap="round" />

    {/* Monitor Stand */}
    <polygon points="76,44 88,39 88,44 76,49" fill="#888E9E" stroke="#252A42" strokeWidth="1.2" />
    {/* Monitor Screen Bezel */}
    <polygon points="56,12 104,32 104,44 56,24" fill="#252A42" stroke="#252A42" strokeWidth="1.5" strokeLinejoin="round" />
    {/* Screen Display */}
    <polygon points="59,15 101,33 101,41 59,23" fill={screenColor} />
    {/* Screen code/chart lines */}
    <line x1="65" y1="20" x2="84" y2="28" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
    <line x1="67" y1="24" x2="94" y2="35" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />

    {/* Keyboard */}
    <polygon points="68,54 88,62 82,65 62,57" fill="#FFFFFF" stroke="#252A42" strokeWidth="1.4" />
    {/* Mouse */}
    <ellipse cx="96" cy="65" rx="3.5" ry="2" fill="#E26D4E" />
  </svg>
);

// 3. Worker Cheering with Both Arms Raised (Upper Left)
const CharacterCheering = () => (
  <svg
    className="adobe-char-figure adobe-char-cheering"
    viewBox="0 0 90 145"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Raised Arms */}
    <path d="M30 46L14 18" stroke="#5E76C8" strokeWidth="6" strokeLinecap="round" />
    <path d="M60 46L76 18" stroke="#5E76C8" strokeWidth="6" strokeLinecap="round" />
    <circle cx="13" cy="16" r="3.8" fill="#F8D4B4" />
    <circle cx="77" cy="16" r="3.8" fill="#F8D4B4" />

    {/* Head & Hair */}
    <circle cx="45" cy="28" r="9" fill="#F8D4B4" />
    <path d="M37 25c1-7 8-10 15-7 5 2 6 7 5 11-4-2-9-1-14 2-3-2-5-4-6-6z" fill="#2E1C12" />

    {/* Torso - Cornflower Blue Pullover */}
    <path d="M32 42h26l-3 38h-20z" fill="#5E76C8" />
    {/* Belt */}
    <rect x="34" y="80" width="22" height="3" fill="#2E1C12" />

    {/* Legs - Dark Indigo/Navy Pants */}
    <path d="M38 83l-4 34-1 22" stroke="#232742" strokeWidth="6.5" strokeLinecap="round" />
    <path d="M52 83l4 34 1 22" stroke="#232742" strokeWidth="6.5" strokeLinecap="round" />
    {/* Shoes */}
    <ellipse cx="33" cy="140" rx="5.5" ry="3" fill="#78343D" />
    <ellipse cx="57" cy="140" rx="5.5" ry="3" fill="#78343D" />
  </svg>
);

// 4. Standing Professional with Laptop (Left Middle)
const CharacterLeftLaptop = () => (
  <svg
    className="adobe-char-figure adobe-char-left-laptop"
    viewBox="0 0 85 145"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Head */}
    <circle cx="40" cy="19" r="8.5" fill="#F8D4B4" />
    <path d="M32 17c0-6 6-10 13-9 5 1 8 5 7 9 0 2-2 4-5 4-4 0-7-4-10-2-3 1-5 0-5-2z" fill="#3D2014" />
    {/* Torso - Maroon Shirt */}
    <path d="M31 31h18l3 34-11 2-12-2z" fill="#7D323F" />
    {/* Arms holding laptop */}
    <path d="M32 34l-7 18 16 9" stroke="#7D323F" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M48 34l5 16-10 10" stroke="#7D323F" strokeWidth="4.5" strokeLinecap="round" />
    {/* Laptop */}
    <polygon points="34,56 55,51 55,63 34,68" fill="#222842" />
    <polygon points="37,54 53,50 53,61 37,65" fill="#4EA8DE" />
    <polygon points="32,67 55,62 51,69 28,74" fill="#DCE0EB" />
    {/* Legs - Teal Slate Trousers */}
    <path d="M35 67l-3 38 2 28" stroke="#3D5A6C" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M45 67l2 38-1 28" stroke="#3D5A6C" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
    {/* Shoes */}
    <ellipse cx="34" cy="138" rx="5.5" ry="3" fill="#1C1818" />
    <ellipse cx="46" cy="138" rx="5.5" ry="3" fill="#1C1818" />
  </svg>
);

// 5. Worker on Phone Call (Center Upper)
const CharacterPhone = () => (
  <svg
    className="adobe-char-figure adobe-char-phone"
    viewBox="0 0 75 145"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="38" cy="20" r="8.5" fill="#F8D4B4" />
    <path d="M30 18c1-7 9-9 15-5 4 3 4 7 2 11-4 0-7-2-11-2-3-1-5-2-6-4z" fill="#4A291A" />
    {/* Hand to ear phone */}
    <path d="M30 40L26 24l5-1" stroke="#F8D4B4" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="23" y="19" width="4" height="7.5" rx="1.5" fill="#222842" />
    {/* White shirt */}
    <path d="M28 33h20l-2 34h-16z" fill="#FFFFFF" stroke="#D1D4DF" strokeWidth="1" />
    <path d="M37 33l1 13 1-13" stroke="#DC4D3C" strokeWidth="2.4" strokeLinecap="round" />
    {/* Legs */}
    <path d="M33 67l-2 38-1 26" stroke="#252A42" strokeWidth="6.2" strokeLinecap="round" />
    <path d="M43 67l3 38 1 26" stroke="#252A42" strokeWidth="6.2" strokeLinecap="round" />
    <ellipse cx="30" cy="135" rx="5" ry="2.8" fill="#18181F" />
    <ellipse cx="47" cy="135" rx="5" ry="2.8" fill="#18181F" />
  </svg>
);

// 6. Standing Professional with Red Coffee Cup (Right Middle)
const CharacterCoffee = () => (
  <svg
    className="adobe-char-figure adobe-char-coffee"
    viewBox="0 0 75 145"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="38" cy="19" r="8.5" fill="#F8D4B4" />
    <path d="M30 17c2-6 9-8 14-5 4 2 5 7 3 10-4-1-8 0-11 1-3-2-5-4-6-6z" fill="#221814" />
    {/* Torso - Warm Earth Mauve Blazer */}
    <path d="M28 32h19l-1 35h-17z" fill="#6E3E37" />
    {/* Arm holding red coffee cup */}
    <path d="M30 36L21 48l11 2" stroke="#6E3E37" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="32" y="47" width="6.5" height="8.5" rx="1.5" fill="#DC4D3C" />
    <ellipse cx="35.2" cy="47" rx="3.2" ry="1.4" fill="#FAF6EE" />
    {/* Legs - Light Slate Blue */}
    <path d="M32 67l-1 38 1 26" stroke="#486D82" strokeWidth="6.2" strokeLinecap="round" />
    <path d="M44 67l3 38 1 26" stroke="#486D82" strokeWidth="6.2" strokeLinecap="round" />
    <ellipse cx="32" cy="135" rx="5.2" ry="2.8" fill="#1F1816" />
    <ellipse cx="48" cy="135" rx="5.2" ry="2.8" fill="#1F1816" />
  </svg>
);

// 7. Standing Woman with Tablet/Notepad (Right Lower)
const CharacterTablet = () => (
  <svg
    className="adobe-char-figure adobe-char-tablet"
    viewBox="0 0 70 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="34" cy="17" r="7.5" fill="#F8D4B4" />
    <path d="M26 16c0-6 7-10 13-7 5 3 6 8 5 13-1 6-4 11-7 13-4-2-8-6-9-11-1-3-2-5-2-8z" fill="#1B171D" />
    {/* Torso - Deep Forest Teal */}
    <path d="M26 30h15l2 30h-17z" fill="#205B4D" />
    {/* Arm holding magenta folder */}
    <path d="M28 34l-7 15 11 6" stroke="#205B4D" strokeWidth="4.2" strokeLinecap="round" />
    <rect x="28" y="49" width="9.5" height="12" rx="1.5" fill="#B43745" />
    {/* Skirt & Legs */}
    <path d="M25 60h19l3 22h-23z" fill="#262A45" />
    <path d="M31 82v40" stroke="#F8D4B4" strokeWidth="4.2" strokeLinecap="round" />
    <path d="M39 82v40" stroke="#F8D4B4" strokeWidth="4.2" strokeLinecap="round" />
    <ellipse cx="31" cy="124" rx="4.2" ry="2.4" fill="#1B171D" />
    <ellipse cx="39" cy="124" rx="4.2" ry="2.4" fill="#1B171D" />
  </svg>
);

// 8. Walking Professional (Right Lower Corner)
const CharacterWalking = () => (
  <svg
    className="adobe-char-figure adobe-char-walking"
    viewBox="0 0 80 145"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="38" cy="17" r="8" fill="#F8D4B4" />
    <path d="M31 15c1-6 8-8 13-5 4 2 5 6 3 10-4 0-7 1-11 1-3-2-4-4-5-6z" fill="#472A1E" />
    {/* White & Blue shirt */}
    <path d="M30 30h17l-1 32h-15z" fill="#FFFFFF" stroke="#D1D4DF" strokeWidth="1" />
    <path d="M28 34l-7 17 6 6" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" />
    <rect x="21" y="53" width="9.5" height="13" rx="1.8" fill="#4EA8DE" />
    {/* Walking legs */}
    <path d="M32 62l-6 36-4 30" stroke="#5872B0" strokeWidth="6.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M42 62l10 36 5 30" stroke="#5872B0" strokeWidth="6.2" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="22" cy="131" rx="5.2" ry="2.8" fill="#1E1815" />
    <ellipse cx="58" cy="131" rx="5.2" ry="2.8" fill="#1E1815" />
  </svg>
);

// 9. Seated Worker at Left Desk
const CharacterSeatedLeft = () => (
  <svg
    className="adobe-char-figure adobe-char-seated-left"
    viewBox="0 0 65 85"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="26" cy="17" r="7" fill="#F8D4B4" />
    <path d="M20 16c1-5 7-7 12-4 3 2 4 5 2 8-3 0-6 1-10 1-2-2-3-3-4-5z" fill="#2B1F18" />
    {/* Torso - Amber Shirt */}
    <path d="M20 26h13l4 26h-17z" fill="#D4863B" />
    <path d="M32 30l13 15h9" stroke="#D4863B" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    {/* Chair */}
    <path d="M15 24v30M9 54h11" stroke="#252A42" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

// 10. Seated Worker at Right Desk
const CharacterSeatedRight = () => (
  <svg
    className="adobe-char-figure adobe-char-seated-right"
    viewBox="0 0 65 85"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="41" cy="17" r="7" fill="#F8D4B4" />
    <path d="M47 16c-1-5-7-7-12-4-3 2-4 5-2 8 3 0 6 1 10 1 2-2 3-3 4-5z" fill="#80261C" />
    {/* Torso - Terracotta Red */}
    <path d="M33 26h13l-2 26h-15z" fill="#DC4D3C" />
    <path d="M35 30l-13 15H13" stroke="#DC4D3C" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    {/* Chair */}
    <path d="M50 24v30M44 54h11" stroke="#252A42" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

// 11. Additional Figure: Professional reviewing document (Middle Right)
const CharacterReviewer = () => (
  <svg
    className="adobe-char-figure adobe-char-reviewer"
    viewBox="0 0 75 145"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="36" cy="19" r="8" fill="#F8D4B4" />
    <path d="M28 17c1-6 8-8 14-5 4 2 5 7 3 11-4 0-7 1-11 1-3-2-5-4-6-7z" fill="#2E1C12" />
    {/* Mustard Yellow Pullover */}
    <path d="M27 32h18l-1 34h-16z" fill="#CBB650" />
    {/* Holding paper */}
    <path d="M29 36l-6 16 12 4" stroke="#CBB650" strokeWidth="4.5" strokeLinecap="round" />
    <rect x="28" y="50" width="11" height="14" rx="1.5" fill="#FFFFFF" stroke="#8E93AA" strokeWidth="1" />
    <line x1="31" y1="54" x2="36" y2="54" stroke="#8E93AA" strokeWidth="1" strokeLinecap="round" />
    <line x1="31" y1="58" x2="36" y2="58" stroke="#8E93AA" strokeWidth="1" strokeLinecap="round" />
    {/* Dark pants */}
    <path d="M31 66l-2 40 1 26" stroke="#282C48" strokeWidth="6.2" strokeLinecap="round" />
    <path d="M41 66l3 40 1 26" stroke="#282C48" strokeWidth="6.2" strokeLinecap="round" />
    <ellipse cx="30" cy="134" rx="5" ry="2.8" fill="#1C1818" />
    <ellipse cx="45" cy="134" rx="5" ry="2.8" fill="#1C1818" />
  </svg>
);

// 12. Bottom Left Corner: Standing Figure
const CharacterBottomLeft = () => (
  <svg
    className="adobe-char-figure adobe-char-bottom-left"
    viewBox="0 0 55 90"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="28" cy="18" r="7.5" fill="#F8D4B4" />
    <path d="M20 18c0-6 7-9 13-7 4 2 5 6 4 10-1 4-4 7-9 7-4 0-7-4-8-10z" fill="#9D3B27" />
    <path d="M22 30h11l2 26h-15z" fill="#FFFFFF" stroke="#D1D4DF" strokeWidth="0.8" />
    <path d="M24 56v28" stroke="#252A42" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M31 56v28" stroke="#252A42" strokeWidth="4.5" strokeLinecap="round" />
  </svg>
);

/* ─── Main Unified Canvas Layout Component ─── */
const AuthLayout = ({
  title,
  subtitle,
  children,
  headlineLine1 = 'BUSINESS,',
  headlineLine2 = 'IN MOTION.',
  supportingStatement = 'Your business. Your customers. Everything flowing together.',
  isRotating = false,
}) => {
  return (
    <div className="adobe-canvas-viewport">
      {/* ─── Top Utility Navigation Bar (Only Back Button, No Logo/Theme Toggle) ─── */}
      <header className="adobe-canvas-nav">
        <Link to="/" className="adobe-return-btn" title="Return to BizFlow Homepage">
          <ArrowLeft size={16} />
          <span>Back to website</span>
        </Link>
      </header>

      {/* ─── Creative Canvas Stage (Non-scrolling 100vh Layout) ─── */}
      <main className="adobe-canvas-stage">
        
        {/* TOP-LEFT: Editorial Display Headline & Statement (Clear, uncluttered) */}
        <section className="adobe-top-left-editorial" aria-label="Brand Title">
          <h1 className="adobe-canvas-title">
            <span className="canvas-title-line">{headlineLine1}</span>
            <span className="canvas-title-line">{headlineLine2}</span>
          </h1>
          <p className="adobe-canvas-subtitle">
            {supportingStatement}
          </p>
        </section>

        {/* TOP-RIGHT: Meeting Sketch Art */}
        <aside className="adobe-top-right-sketch" aria-label="Team meeting illustration">
          <div className="adobe-sketch-card">
            <MeetingSketch />
          </div>
        </aside>

        {/* ─── Rich Realistic Vector Characters Layer (Surrounding the card cleanly) ─── */}
        <div className="adobe-illustrations-layer" aria-hidden="true">
          {/* Upper Left: Cheering Worker (Positioned safely away from title) */}
          <CharacterCheering />

          {/* Middle Left: Standing Laptop Worker */}
          <CharacterLeftLaptop />

          {/* Lower Left Desk Cluster + Seated Programmer */}
          <div className="adobe-workstation-cluster adobe-cluster-left">
            <CharacterSeatedLeft />
            <IsometricWorkstation className="adobe-desk-left" screenColor="#4EA8DE" />
          </div>

          {/* Top Center-Right: Worker on Phone */}
          <CharacterPhone />

          {/* Upper Right Desk Cluster + Seated Worker */}
          <div className="adobe-workstation-cluster adobe-cluster-right">
            <IsometricWorkstation className="adobe-desk-right" screenColor="#52C41A" />
            <CharacterSeatedRight />
          </div>

          {/* Right Middle: Standing Worker with Coffee */}
          <CharacterCoffee />

          {/* Right Middle-Lower: Document Reviewer */}
          <CharacterReviewer />

          {/* Right Lower: Standing Professional with Tablet */}
          <CharacterTablet />

          {/* Right Lower: Walking Professional */}
          <CharacterWalking />

          {/* Bottom Left Corner: Standing Figure */}
          <CharacterBottomLeft />
        </div>

        {/* ─── CENTER AUTHENTICATION CARD (Unified Warm Theme, Zero Overflow) ─── */}
        <section className="adobe-center-card-wrapper" aria-label="Authentication Form">
          <div className={`adobe-auth-card ${isRotating ? 'is-rotating-out' : ''}`}>
            
            {/* Card Header */}
            <div className="adobe-card-header">
              <h2 className="adobe-card-title">{title}</h2>
              {subtitle && <p className="adobe-card-desc">{subtitle}</p>}
            </div>

            {/* Inner Content */}
            <div className="adobe-card-body">
              {children}
            </div>

          </div>
        </section>

      </main>
    </div>
  );
};

export default AuthLayout;
