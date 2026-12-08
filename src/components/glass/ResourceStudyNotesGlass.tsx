import React from 'react';
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion';
import './glassOptics';

interface ResourceStudyNotesGlassProps {
  title: string;
}

export const ResourceStudyNotesGlass: React.FC<ResourceStudyNotesGlassProps> = ({ title }) => {
  return (
    <section className="resource-section space-y-3" aria-label="Study guide notes">
      <GlassAccordion variant="tiles" tempo="quick">
        <GlassAccordionList>
          <GlassAccordionItem value="how-to-use">
            <GlassAccordionTrigger>How to study {title}</GlassAccordionTrigger>
            <GlassAccordionContent>
              Work through sections sequentially and complete each practical checklist before moving forward. You can download both PDF and editable DOCX copies using the toolbar above.
            </GlassAccordionContent>
          </GlassAccordionItem>

          <GlassAccordionItem value="offline-formats">
            <GlassAccordionTrigger>Offline PDF and DOCX editions</GlassAccordionTrigger>
            <GlassAccordionContent>
              PDF preserves clean printable formatting across devices, while DOCX lets you customize notes, track progress, and adapt templates in Word, Google Docs, or LibreOffice.
            </GlassAccordionContent>
          </GlassAccordionItem>
        </GlassAccordionList>
      </GlassAccordion>
    </section>
  );
};

export default ResourceStudyNotesGlass;
