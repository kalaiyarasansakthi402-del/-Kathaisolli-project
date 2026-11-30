import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileWarning } from 'lucide-react';

export const DisclaimerPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Disclaimer (பொறுப்புத் துறப்பு) | Kathaisolli';
  }, []);

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-[#F7F8ED] dark:bg-[#03261C] text-[#173D2E] dark:text-[#F8F5E9] transition-colors">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white dark:bg-[#083325] rounded-[32px] p-8 sm:p-12 border-2 border-[#E3DCBA] dark:border-[#124835] shadow-xl text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F0E2] dark:bg-[#064E3B] text-[#064E3B] dark:text-[#A7F3D0] flex items-center justify-center mx-auto">
            <FileWarning className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-serif text-[#064E3B] dark:text-[#F8F5E9]">
            Disclaimer (பொறுப்புத் துறப்பு)
          </h1>
          <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 font-tamil leading-relaxed">
            அதிகாரப்பூர்வ பொறுப்புத் துறப்பு ஆவணம் விரைவில் சேர்க்கப்படும்.
          </p>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
            The official Disclaimer document is pending publication. In the meantime, please review our{' '}
            <Link to="/terms" className="text-[#064E3B] dark:text-[#00C878] font-semibold underline">
              Terms &amp; Conditions
            </Link>{' '}
            or{' '}
            <Link to="/contact" className="text-[#064E3B] dark:text-[#00C878] font-semibold underline">
              Contact Us
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

export default DisclaimerPage;
