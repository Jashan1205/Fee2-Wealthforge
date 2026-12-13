import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <section className="flex flex-col items-center justify-center text-center py-24 px-4">
    <p className="text-6xl font-extrabold text-brand-500">404</p>
    <h1 className="text-2xl font-bold mt-4">Page not found</h1>
    <p className="text-slate-500 dark:text-slate-400 mt-2 mb-8">That page doesn&apos;t exist or has moved.</p>
    <Link to="/app/dashboard" className="px-6 py-3 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white font-semibold hover:brightness-110 transition">
      Back to dashboard
    </Link>
  </section>
);

export default NotFound;
