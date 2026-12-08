import React, { useEffect } from 'react';
import { setGlassTempo } from '@/components/liquid-glass/engine';
import { GlassToaster } from '@/components/liquid-glass/glass-toast';

export const PublicToaster: React.FC = () => {
  useEffect(() => {
    setGlassTempo('quick');
  }, []);

  return <GlassToaster side="top" align="end" offset={68} />;
};

export default PublicToaster;
