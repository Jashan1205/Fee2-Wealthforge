import React, { useEffect, useRef } from 'react';
import Chart from '../lib/chart';

const BaseChart = ({ type = 'line', data, options, className = 'w-full h-full' }) => {
  const canvasRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    if (chartInstance.current) {
      if (chartInstance.current.config.type === type) {
        chartInstance.current.data = data;
        chartInstance.current.options = options;
        chartInstance.current.update('none'); // Update without animation for buttery smoothness
        return;
      } else {
        chartInstance.current.destroy();
      }
    }

    chartInstance.current = new Chart(canvasRef.current, {
      type,
      data,
      options,
    });
  }, [type, data, options]);

  useEffect(() => {
    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
        chartInstance.current = null;
      }
    };
  }, []);

  return <canvas ref={canvasRef} className={className}></canvas>;
};

export default React.memo(BaseChart);
