import React, { useEffect } from 'react';
import { FileWarning } from 'lucide-react';

export const DisclaimerPage: React.FC = () => {
  useEffect(() => {
    document.title = 'பொறுப்பு துறப்பு (Disclaimer) | Kathaisolli';
  }, []);

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 lg:px-8 bg-[#FAF7EE] dark:bg-[#03261C] text-[#173D2E] dark:text-[#F8F5E9] transition-colors">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E8F0E2] dark:bg-[#083325] border border-[#064E3B]/20 text-[#064E3B] dark:text-[#A7F3D0] flex items-center justify-center shrink-0">
            <FileWarning className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black font-serif text-[#064E3B] dark:text-[#A7F3D0]">
              பொறுப்பு துறப்பு (Disclaimer)
            </h1>
          </div>
        </div>

        {/* Tamil Disclaimer */}
        <section className="bg-white dark:bg-[#083325] p-6 sm:p-8 rounded-3xl border border-[#E3DCBA] dark:border-[#124835] shadow-sm space-y-4 text-sm sm:text-base font-tamil text-[#173D2E]/90 dark:text-stone-200 leading-relaxed text-justify [&_h2]:text-left">
          <h2 className="text-lg sm:text-xl font-bold text-[#064E3B] dark:text-[#A7F3D0]">
            பொறுப்பு துறப்பு
          </h2>
          <p>
            "கதைசொல்லி" எனும் இந்த ஒலிப்புத்தக நூலகம், வாசகர்கள் மற்றும் அறிவைத் தேடும் அனைவரும் புத்தகங்களை இணையவழியில் கேட்டு மகிழ்வதற்காக உருவாக்கப்பட்ட இலவசக் கேட்பகத் தளமாகும்.
          </p>
          <p>
            இந்தத் தளத்தில் இடம்பெறும் ஒலிப்புத்தகங்கள் கேட்பதற்காக மட்டுமே வழங்கப்படுகின்றன. இப்புத்தகங்கள் விற்பனைக்காகவோ அல்லது பதிவிறக்கம் செய்வதற்காகவோ வழங்கப்படுவதில்லை.
          </p>
          <p>
            இந்தத் தளத்தில் இடம்பெறும் புத்தகங்கள், கதைகள், கவிதைகள், கட்டுரைகள் மற்றும் பிற படைப்புகளின் பதிப்புரிமை அந்தந்த எழுத்தாளர்கள், பதிப்பாளர்கள் அல்லது உரிமையாளர்களுக்குச் சொந்தமானது.
          </p>
          <p>
            இந்தத் தளத்தில் இடம்பெறும் எந்தவொரு ஒலிப்பதிவையும் நிர்வாகத்தின் அல்லது உரிய பதிப்புரிமை உரிமையாளரின் முன் அனுமதியின்றி பதிவிறக்கம் செய்தல், நகலெடுத்தல், மறுபதிப்பு செய்தல், விநியோகித்தல் அல்லது வணிக நோக்கத்திற்காகப் பயன்படுத்துதல் தடைசெய்யப்பட்டுள்ளது.
          </p>
          <p>
            இந்த செயலி / இணையதளம் வழங்கும் ஒலிப்புத்தகங்களின் உள்ளடக்கங்கள் கல்வி, இலக்கியம், தகவல் மற்றும் பொழுதுபோக்கு நோக்கங்களுக்காக மட்டுமே வழங்கப்படுகின்றன.
          </p>
        </section>

        {/* English Disclaimer */}
        <section className="bg-white dark:bg-[#083325] p-6 sm:p-8 rounded-3xl border border-[#E3DCBA] dark:border-[#124835] shadow-sm space-y-4 text-sm sm:text-base text-[#173D2E]/90 dark:text-stone-200 leading-relaxed text-justify [&_h2]:text-left">
          <h2 className="text-lg sm:text-xl font-bold font-serif text-[#064E3B] dark:text-[#A7F3D0]">
            Disclaimer
          </h2>
          <p>
            "Kadhaisolli" an Audiobook Library is an online listening platform created for readers, learners, and knowledge seekers to enjoy audiobooks through online streaming.
          </p>
          <p>
            All audiobooks available on this app/ website are provided strictly for listening purposes only. The books are not offered for sale or download.
          </p>
          <p>
            All books, stories, poems, articles, and other literary works available on this platform remain the intellectual property of their respective authors, publishers, or copyright owners.
          </p>
          <p>
            Downloading, copying, reproducing, redistributing, republishing, or commercially exploiting any audio content without prior authorization from the app/ website administration or the respective copyright owner is strictly prohibited.
          </p>
          <p>
            All content is provided for educational, literary, informational, and entertainment purposes only.
          </p>
        </section>
      </div>
    </div>
  );
};

export default DisclaimerPage;
