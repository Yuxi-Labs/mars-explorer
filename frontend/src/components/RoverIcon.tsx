export default function RoverIcon({ className }: { className?: string }) {
  return (
    <svg 
      className={className}
      viewBox="0 0 24 24" 
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Rover body */}
      <rect x="6" y="8" width="12" height="6" rx="1" />
      {/* Mast/camera */}
      <rect x="10" y="4" width="4" height="4" rx="0.5" />
      <line x1="12" y1="8" x2="12" y2="4" stroke="currentColor" strokeWidth="1" />
      {/* Wheels */}
      <circle cx="8" cy="16" r="2" />
      <circle cx="12" cy="16" r="2" />
      <circle cx="16" cy="16" r="2" />
      {/* Antenna */}
      <line x1="14" y1="8" x2="16" y2="6" stroke="currentColor" strokeWidth="1" />
      <circle cx="16" cy="6" r="0.5" />
    </svg>
  );
}
