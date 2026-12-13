"use client";

export default function Credits({ className = "", missing }: { className?: string; missing: number }) {
  const link = "underline decoration-[#f5e9cf]/40 underline-offset-2 hover:decoration-[#f5e9cf]";
  return (
    <p className={`max-w-md text-[0.7rem] leading-relaxed text-[#f5e9cf]/70 ${className}`}>
      {missing > 0 && (
        <>
          {missing} meetup{missing === 1 ? " has" : "s have"} no location yet and {missing === 1 ? "is" : "are"} not shown.{" "}
        </>
      )}
      Boundaries:{" "}
      <a href="https://github.com/datameet/maps" target="_blank" rel="noopener noreferrer" className={link}>
        DataMeet India
      </a>{" "}
      (CC BY 4.0, CC BY 2.5 IN), as per the Survey of India. Locations ©{" "}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className={link}>
        OpenStreetMap contributors
      </a>
      .
    </p>
  );
}
