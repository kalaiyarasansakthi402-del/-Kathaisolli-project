import React, { useEffect } from 'react';
import { BookOpen } from 'lucide-react';

export const TermsConditionsPage: React.FC = () => {
  useEffect(() => {
    document.title = 'விதிமுறைகள் மற்றும் நிபந்தனைகள் (Terms & Conditions) | Kathaisolli';
  }, []);

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 lg:px-8 bg-[#FAF7EE] dark:bg-[#03261C] text-[#173D2E] dark:text-[#F8F5E9] transition-colors">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E8F0E2] dark:bg-[#083325] border border-[#064E3B]/20 text-[#064E3B] dark:text-[#A7F3D0] flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-serif text-[#064E3B] dark:text-[#A7F3D0]">
            விதிமுறைகளும் நிபந்தனைகளும் (Terms &amp; Conditions)
          </h1>
        </div>

        {/* Tamil Terms & Conditions (10 Sections) */}
        <section className="bg-white dark:bg-[#083325] p-6 sm:p-8 rounded-3xl border border-[#E3DCBA] dark:border-[#124835] shadow-sm space-y-4 text-sm font-tamil text-[#173D2E]/90 dark:text-stone-200 leading-relaxed text-justify [&_h2]:text-left [&_h3]:text-left">
          <h2 className="text-xl font-bold text-[#064E3B] dark:text-[#A7F3D0]">
            விதிமுறைகளும் நிபந்தனைகளும்
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">1. செயலி / இணையதளத்தின் நோக்கம்</h3>
            <p>இந்த செயலி / இணையதளம் ஒலிப்புத்தகங்களை இணையவழியில் கேட்பதற்காக மட்டுமே உருவாக்கப்பட்டுள்ளது. இது புத்தக விற்பனைத் தளமல்ல.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">2. ஒலிப்புத்தகங்களைப் பயன்படுத்துதல்</h3>
            <p>வாசகர்கள் செயலி / இணையதளத்தில் உள்ள ஒலிப்புத்தகங்களை ஆன்லைனில் கேட்கலாம். ஒலிப்புத்தகங்களைப் பதிவிறக்கம் செய்யவோ அல்லது தனிப்பட்ட கோப்புகளாகச் சேமிக்கவோ அனுமதி இல்லை.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">3. பதிப்புரிமைப் பாதுகாப்பு</h3>
            <p>இந்தத் தளத்தில் இடம்பெறும் அனைத்து ஒலிப்புத்தகங்களும் உரிய பதிப்புரிமைச் சட்டங்களுக்கு உட்பட்டவை. எழுத்தாளர்கள், பதிப்பாளர்கள் மற்றும் படைப்பாளர்களின் உரிமைகள் மதிக்கப்பட வேண்டும்.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">4. தடைசெய்யப்பட்ட செயல்பாடுகள்</h3>
            <p>பின்வரும் செயல்பாடுகள் அனுமதிக்கப்படாது:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>ஒலிப்புத்தகங்களைப் பதிவிறக்கம் செய்தல்.</li>
              <li>ஒலிப்பதிவுகளைத் திருட்டுத்தனமாக நகலெடுத்தல்.</li>
              <li>ஒலிப்புத்தகங்களை வேறு செயலி / இணையதளங்களில் பதிவேற்றுதல்.</li>
              <li>ஒலிப்பதிவுகளை மற்றவர்களுக்கு விநியோகித்தல்.</li>
              <li>ஒலிப்பதிவுகளை விற்பனை செய்தல்.</li>
              <li>ஒலிப்புத்தகங்களை வணிக நோக்கத்திற்காகப் பயன்படுத்துதல்.</li>
              <li>செயலி / இணையதளத்தின் பாதுகாப்பு அல்லது செயல்பாட்டைச் சீர்குலைத்தல்.</li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">5. இலவசக் கேட்கும் வசதி</h3>
            <p>இந்த செயலி / இணையதளத்தில் வழங்கப்படும் ஒலிப்புத்தகங்கள் கேட்பதற்காக மட்டுமே வழங்கப்படுகின்றன. எந்தவொரு புத்தகமும் இந்தத் தளத்தின் மூலம் விற்பனை செய்யப்படுவதில்லை.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">6. செயலி / இணையதள நிர்வாகத்தின் உரிமைகள்</h3>
            <p>தேவையான சூழ்நிலைகளில் ஒலிப்புத்தகங்களைச் சேர்க்கவும், நீக்கவும், மாற்றவும் அல்லது தற்காலிகமாக நிறுத்தவும் நிர்வாகத்திற்கு உரிமை உண்டு.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">7. பயனர் கணக்கு</h3>
            <p>உறுப்பினர் பதிவு வசதி இருந்தால், பயனர்கள் தங்களுடைய சரியான தகவல்களை வழங்க வேண்டும். தங்களுடைய கணக்கைப் பிறர் தவறாகப் பயன்படுத்தாமல் பாதுகாக்க வேண்டும்.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">8. விதிமுறைகளை மீறுதல்</h3>
            <p>இந்த விதிமுறைகளை மீறும் பயனர்களின் கணக்குகளைத் தற்காலிகமாக நிறுத்தவோ நிரந்தரமாக முடக்கவோ நிர்வாகத்திற்கு உரிமை உண்டு.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">9. சட்ட நடைமுறைகள்</h3>
            <p>இந்த செயலி / இணையதளம் இந்தியாவில் பொருந்தக்கூடிய சட்டங்களுக்கு உட்பட்டுச் செயல்படும்.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">10. விதிமுறைகளில் மாற்றங்கள்</h3>
            <p>இந்த விதிமுறைகள் மற்றும் நிபந்தனைகளைத் தேவைக்கேற்ப புதுப்பிக்க நிர்வாகத்திற்கு உரிமை உண்டு.</p>
          </div>
        </section>

        {/* English Terms & Conditions (10 Sections) */}
        <section className="bg-white dark:bg-[#083325] p-6 sm:p-8 rounded-3xl border border-[#E3DCBA] dark:border-[#124835] shadow-sm space-y-4 text-sm text-[#173D2E]/90 dark:text-stone-200 leading-relaxed text-justify [&_h2]:text-left [&_h3]:text-left">
          <h2 className="text-xl font-bold font-serif text-[#064E3B] dark:text-[#A7F3D0]">
            Terms &amp; Conditions
          </h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">1. Purpose of the App/Website</h3>
            <p>This app/ website is exclusively designed as an online audiobook listening platform. It is not an online bookstore or audiobook sales platform.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">2. Use of Audiobooks</h3>
            <p>Users are permitted to listen to audiobooks through online streaming only. Downloading or saving audiobooks as independent audio files is not permitted.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">3. Copyright Protection</h3>
            <p>All audiobooks available on this platform are subject to applicable copyright laws. The rights of authors, publishers, narrators, and other content creators must be respected.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">4. Prohibited Activities</h3>
            <p>Users are strictly prohibited from:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Downloading audiobooks.</li>
              <li>Illegally copying audio recordings.</li>
              <li>Uploading audiobooks to other app/ websites.</li>
              <li>Redistributing audio recordings.</li>
              <li>Selling audiobooks or audio content.</li>
              <li>Using audiobooks for unauthorized commercial purposes.</li>
              <li>Interfering with the app/ website's security or functionality.</li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">5. Free Listening Service</h3>
            <p>Audiobooks available on this app/ website are provided exclusively for listening purposes. No books are offered for sale through this platform.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">6. Rights of App/Website Administration</h3>
            <p>The app/ website administration reserves the right to add, remove, modify, or temporarily suspend any audiobook or service whenever necessary.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">7. User Accounts</h3>
            <p>Where registration is required, users must provide accurate information and maintain the security of their accounts.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">8. Violation of Terms</h3>
            <p>We reserve the right to suspend or permanently terminate accounts belonging to users who violate these Terms and Conditions.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">9. Governing Law</h3>
            <p>This app/ website shall operate in accordance with applicable laws of India.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">10. Changes to Terms</h3>
            <p>We reserve the right to update or modify these Terms and Conditions whenever necessary.</p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default TermsConditionsPage;
