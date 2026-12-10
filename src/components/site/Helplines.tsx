"use client";

import { useState } from "react";

const lines = [
  ["Tele-MANAS", "14416"],
  ["iCALL", "9152987821"],
  ["NIMHANS", "080-46110007"],
];

export default function Helplines() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="site-btn" type="button" onClick={() => setOpen(true)}>Contact local emergency help</button>
      {open && (
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal" style={{ width: 460 }} onClick={(e) => e.stopPropagation()}>
            <h2>Contact Local Emergency Help</h2>
            <p>If you or someone you know needs urgent support, please reach out to one of these helplines.</p>
            <ul className="ticks">
              {lines.map(([name, phone]) => <li key={name}><strong>{name}</strong> — {phone}</li>)}
            </ul>
            <div className="footer-row"><button className="site-btn" type="button" onClick={() => setOpen(false)}>Close</button></div>
          </div>
        </div>
      )}
    </>
  );
}
