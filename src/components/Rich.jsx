import React from 'react';

// Renders a string containing <b>…</b> / <em>…</em> as React elements (no innerHTML).
const Rich = ({ text }) =>
  text.split(/(<b>.*?<\/b>|<em>.*?<\/em>)/g).map((part, i) => {
    if (part.startsWith('<b>')) return <b key={i}>{part.slice(3, -4)}</b>;
    if (part.startsWith('<em>')) return <em key={i}>{part.slice(4, -5)}</em>;
    return part;
  });

export default Rich;
