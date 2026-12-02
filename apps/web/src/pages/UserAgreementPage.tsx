import React, { useEffect } from 'react';
import { FileCheck2 } from 'lucide-react';

export const UserAgreementPage: React.FC = () => {
  useEffect(() => {
    document.title = 'பயனர் ஒப்பந்தம் (User Agreement) | Kathaisolli';
  }, []);

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 lg:px-8 bg-[#FAF7EE] dark:bg-[#03261C] text-[#173D2E] dark:text-[#F8F5E9] transition-colors">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E8F0E2] dark:bg-[#083325] border border-[#064E3B]/20 text-[#064E3B] dark:text-[#A7F3D0] flex items-center justify-center shrink-0">
            <FileCheck2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black font-serif text-[#064E3B] dark:text-[#A7F3D0]">
              பயனர் ஒப்பந்தம் (USER AGREEMENT)
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">Last Updated: 01/12/2026</p>
          </div>
        </div>

        {/* Tamil User Agreement (13 Sections) */}
        <section className="bg-white dark:bg-[#083325] p-6 sm:p-8 rounded-3xl border border-[#E3DCBA] dark:border-[#124835] shadow-sm space-y-4 text-sm font-tamil text-[#173D2E]/90 dark:text-stone-200 leading-relaxed text-justify [&_h2]:text-left [&_h3]:text-left">
          <h2 className="text-xl font-bold text-[#064E3B] dark:text-[#A7F3D0]">பயனர் ஒப்பந்தம் (USER AGREEMENT)</h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">1. அறிமுகம்</h3>
            <p>எங்கள் "கதைசொல்லி" எனும் ஆன்லைன் ஒலிப்புத்தக நூலகத்திற்கு உங்களை வரவேற்கிறோம்.</p>
            <p>இந்த இணையதளம் பல்வேறு தலைப்புகளில் உள்ள ஒலிப்புத்தகங்களைப் பயனர்கள் இலவசமாக ஆன்லைனில் கேட்பதற்காக உருவாக்கப்பட்டுள்ளது.</p>
            <p>எங்கள் இணையதளத்தைப் பார்வையிடுவது, கணக்கைப் பதிவு செய்வது அல்லது உள்நுழைந்து சேவைகளைப் பயன்படுத்துவது ஆகியவற்றின் மூலம் இந்தப் பயனர் ஒப்பந்தத்தில் குறிப்பிடப்பட்டுள்ள விதிமுறைகளை ஏற்றுக்கொள்கிறீர்கள்.</p>
            <p>இந்த ஒப்பந்தத்தின் விதிமுறைகளை ஏற்றுக்கொள்ளவில்லை என்றால், எங்கள் இணையதளச் சேவைகளைப் பயன்படுத்த வேண்டாம்.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">2. கணக்குப் பதிவு மற்றும் உள்நுழைவு</h3>
            <p>ஒலிப்புத்தகங்களைக் கேட்பதற்கு முன்பு பயனர்கள் இணையதளத்தில் கணக்கைப் பதிவு செய்து உள்நுழைய வேண்டும். பதிவு செய்யும்போது சரியான மற்றும் உண்மையான தகவல்களை வழங்க வேண்டும். ஒவ்வொரு பயனரும் தங்களுக்கென தனிப்பட்ட கணக்கைப் பயன்படுத்த வேண்டும். கணக்கின் கடவுச்சொல்லை ரகசியமாகப் பாதுகாப்பது பயனரின் பொறுப்பாகும். தங்களுடைய கணக்கின் மூலம் நடைபெறும் செயல்பாடுகளுக்கு பயனரே பொறுப்பாவார். மற்றவர்களின் கணக்கைப் பயன்படுத்தவோ, அனுமதியின்றி அணுகவோ கூடாது.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">3. Forgot Password – கடவுச்சொல்லை மறந்துவிட்டால்</h3>
            <p>பயனர் தனது கணக்கின் கடவுச்சொல்லை மறந்துவிட்டால், இணையதளத்தில் உள்ள Forgot Password வசதியின் மூலம் கடவுச்சொல் மீட்டெடுப்பு கோரிக்கையைச் சமர்ப்பிக்கலாம். கடவுச்சொல் மீட்டெடுப்பு கோரிக்கை பதிவு செய்யப்பட்ட மின்னஞ்சல் முகவரி அல்லது அங்கீகரிக்கப்பட்ட சரிபார்ப்பு முறையின் மூலம் உறுதிப்படுத்தப்படலாம். கணக்கின் உரிமையை உறுதிப்படுத்துவதற்காக நிர்வாகக் குழு கூடுதல் விவரங்கள் அல்லது சரிபார்ப்பு ஆவணங்களைக் கோரலாம்.</p>
            <p>பாதுகாப்பு மற்றும் சரிபார்ப்பு நடைமுறைகளுக்கு உட்பட்டு, கடவுச்சொல் மீட்டெடுப்பு கோரிக்கையை நிறைவேற்ற அதிகபட்சம் 20 வேலை நாட்கள் வரை ஆகலாம். பயனரின் பழைய கடவுச்சொல்லை நிர்வாகக் குழு தெரிவிக்காது. பாதுகாப்பான கடவுச்சொல் மீட்டமைப்பு (Password Reset) நடைமுறை மட்டுமே பயன்படுத்தப்படும். தவறான தகவல்கள் அல்லது போதிய உரிமைச் சரிபார்ப்பு இல்லாத கோரிக்கைகள் நிராகரிக்கப்படலாம்.</p>
            <p className="font-semibold text-[#064E3B] dark:text-[#A7F3D0]">முக்கிய குறிப்பு: 20 வேலை நாட்கள் என்பது அதிகபட்ச செயலாக்கக் காலமாகும். வேலை நாட்கள் என்பது வார இறுதி நாட்கள் மற்றும் அறிவிக்கப்பட்ட அரசு விடுமுறை நாட்களைத் தவிர்த்துக் கணக்கிடப்படும்.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">4. ஒலிப்புத்தகச் சேவை</h3>
            <p>எங்கள் இணையதளத்தில் கிடைக்கும் ஒலிப்புத்தகங்களை ஆன்லைனில் கேட்பதற்கு மட்டுமே அனுமதி வழங்கப்படுகிறது. ஒலிப்புத்தகங்களைக் கேட்பதற்கு பயனர்கள் எந்தக் கட்டணமும் செலுத்த வேண்டியதில்லை. இந்த இணையதளத்தில் புத்தகங்கள் அல்லது ஒலிப்புத்தகங்கள் விற்பனை செய்யப்படுவதில்லை. ஒலிப்புத்தகங்களைப் பதிவிறக்கம் செய்யவோ, நகலெடுக்கவோ, மறுபதிவு செய்யவோ அனுமதி இல்லை. வணிக நோக்கத்திற்காகப் பயன்படுத்தக் கூடாது.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">5. பதிப்புரிமை மற்றும் அறிவுசார் சொத்துரிமை</h3>
            <p>இணையதளத்தில் இடம்பெறும் புத்தகங்கள், எழுத்துப் படைப்புகள், ஒலிப்பதிவுகள், படங்கள் மற்றும் பிற உள்ளடக்கங்கள் அவற்றின் உரிமையாளர்களுக்குச் சொந்தமானவை. உரிய பதிப்புரிமை உரிமையாளர்களின் அனுமதி அல்லது பொருந்தக்கூடிய சட்டப்பூர்வ அடிப்படையின் கீழ் மட்டுமே உள்ளடக்கங்கள் வழங்கப்பட வேண்டும். பதிப்புரிமை மீறல் தொடர்பான புகார்களை Copyright Complaint Form மூலம் சமர்ப்பிக்கலாம். பதிப்புரிமை மீறல் உறுதிப்படுத்தப்பட்டால், சம்பந்தப்பட்ட உள்ளடக்கம் முடக்கப்படலாம் அல்லது நீக்கப்படலாம்.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">6. பயனர்களின் நடத்தை விதிமுறைகள்</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>இணையதளத்தின் பாதுகாப்பைச் சீர்குலைக்க முயற்சிக்கக் கூடாது.</li>
              <li>அனுமதியின்றி பிற பயனர்களின் கணக்குகளை அணுகக் கூடாது.</li>
              <li>ஒலிப்புத்தகங்களைப் பதிவிறக்கம் செய்ய அல்லது நகலெடுக்கத் தொழில்நுட்ப வழிகளைப் பயன்படுத்தக் கூடாது.</li>
              <li>தீங்கு விளைவிக்கும் மென்பொருள் அல்லது இணைப்புகளைப் பதிவேற்றக் கூடாது.</li>
              <li>சட்டவிரோதமான அல்லது பிறருக்கு தீங்கு விளைவிக்கும் உள்ளடக்கங்களைப் பகிரக் கூடாது.</li>
              <li>இணையதளத்தின் இயல்பான செயல்பாட்டைத் தடுக்க முயற்சிக்கக் கூடாது.</li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">7. கணக்கு முடக்கம் அல்லது ரத்து</h3>
            <p>இந்த ஒப்பந்தத்தின் விதிமுறைகளை மீறும் பயனர்களின் கணக்குகளை எச்சரிக்கையுடன் அல்லது தேவையான சூழ்நிலைகளில் முன்னறிவிப்பின்றி தற்காலிகமாக முடக்கவோ நிரந்தரமாக ரத்து செய்யவோ நிர்வாகத்திற்கு உரிமை உண்டு.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">8. சேவையின் கிடைக்கும் தன்மை</h3>
            <p>பராமரிப்பு, தொழில்நுட்பக் கோளாறு, சர்வர் பிரச்சினை அல்லது பிற காரணங்களால் சேவை தற்காலிகமாக நிறுத்தப்படலாம். எந்தவொரு சேவையும் எப்போதும் தடையின்றி கிடைக்கும் என்று உத்தரவாதம் அளிக்கப்படவில்லை.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">9. தனியுரிமை மற்றும் தனிப்பட்ட தகவல்கள்</h3>
            <p>பயனர்களின் தனிப்பட்ட தகவல்கள் எங்கள் Privacy Policy மற்றும் பொருந்தக்கூடிய தரவுப் பாதுகாப்புச் சட்டங்களின்படி கையாளப்படும்.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">10. பொறுப்பின் வரம்பு</h3>
            <p>தொழில்நுட்பத் தடைகள், இணைய இணைப்புப் பிரச்சினைகள் அல்லது தற்காலிகச் சேவை நிறுத்தங்கள் தொடர்பாக சட்டம் அனுமதிக்கும் வரம்பிற்குள் மட்டுமே எங்கள் பொறுப்பு இருக்கும். சட்டத்தால் விலக்க முடியாத பொறுப்புகள் விலக்கப்படுவதில்லை.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">11. ஒப்பந்தத்தில் மாற்றங்கள்</h3>
            <p>இந்தப் பயனர் ஒப்பந்தத்தில் தேவைக்கேற்ப மாற்றங்கள் அல்லது புதுப்பிப்புகள் செய்யப்படலாம். புதுப்பிக்கப்பட்ட ஒப்பந்தம் இணையதளத்தில் வெளியிடப்படும்.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">12. பொருந்தும் சட்டம்</h3>
            <p>இந்த ஒப்பந்தம் இந்தியாவின் பொருந்தக்கூடிய சட்டங்களின்படி நிர்வகிக்கப்படும்.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">13. பயனர் ஒப்புதல்</h3>
            <p>கணக்கைப் பதிவு செய்யும்போது அல்லது சேவைகளைப் பயன்படுத்தும்போது, இந்தப் பயனர் ஒப்பந்தம், Terms &amp; Conditions மற்றும் Privacy Policy ஆகியவற்றைப் படித்து புரிந்துகொண்டு ஏற்றுக்கொண்டதாகக் கருதப்படும்.</p>
          </div>
        </section>

        {/* English User Agreement (13 Sections) */}
        <section className="bg-white dark:bg-[#083325] p-6 sm:p-8 rounded-3xl border border-[#E3DCBA] dark:border-[#124835] shadow-sm space-y-4 text-sm text-[#173D2E]/90 dark:text-stone-200 leading-relaxed text-justify [&_h2]:text-left [&_h3]:text-left">
          <h2 className="text-xl font-bold font-serif text-[#064E3B] dark:text-[#A7F3D0]">USER AGREEMENT</h2>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">1. Introduction</h3>
            <p>Welcome to Our "Kadhaisolli" an Audiobook Library! By visiting our website, registering an account, logging in, or using our services, you agree to comply with the terms and conditions stated in this User Agreement. If you do not agree with these terms, please do not use our services.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">2. User Registration and Login</h3>
            <p>Users must register and log in before accessing audiobooks, provide accurate information, maintain their own account, and keep passwords confidential. Users are responsible for activities conducted through their accounts.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">3. Forgot Password – Password Recovery</h3>
            <p>If a user forgets their account password, they may submit a password recovery request through Forgot Password. Subject to security checks and verification procedures, it may take up to a maximum of 20 working days to process and complete a password recovery request. We will never disclose existing passwords; only a secure reset procedure is provided.</p>
            <p className="font-semibold text-[#064E3B] dark:text-[#A7F3D0]">Important Note: The maximum processing period is 20 working days, excluding weekends and officially declared public holidays.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">4. Audiobook Services</h3>
            <p>Our platform provides audiobooks strictly for free online listening. We do not sell books or audiobooks. Downloading, copying, reproducing, redistributing, republishing, or commercial use is not permitted.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">5. Copyright and Intellectual Property</h3>
            <p>Materials belong to their respective copyright owners and are made available only with appropriate permissions, licenses, or another applicable legal basis. Copyright concerns may be reported through our Copyright Complaint Form.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">6. User Conduct</h3>
            <p>Users must not attempt to compromise website security, access another user's account, use unauthorized methods to download/copy audiobooks, upload harmful software/links, share illegal content, or disrupt normal website operation.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">7. Account Suspension or Termination</h3>
            <p>We reserve the right to temporarily suspend or permanently terminate accounts that violate this User Agreement, subject to applicable law.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">8. Service Availability</h3>
            <p>Services may be temporarily interrupted due to maintenance, technical failures, or server issues; uninterrupted availability is not guaranteed.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">9. Privacy and Personal Information</h3>
            <p>Users' personal information is handled in accordance with our Privacy Policy and applicable data protection laws.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">10. Limitation of Liability</h3>
            <p>To the extent permitted by applicable law, we are not responsible for temporary service interruptions or issues beyond reasonable control. Nothing excludes liability that cannot legally be excluded.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">11. Changes to This Agreement</h3>
            <p>We may update this User Agreement when necessary and publish updated versions on our website.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">12. Governing Law</h3>
            <p>This agreement is governed by the applicable laws of India, subject to the jurisdiction of competent courts.</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">13. User Acceptance</h3>
            <p>By registering an account or using our services, users acknowledge that they have read, understood, and agreed to this User Agreement, Terms &amp; Conditions, and Privacy Policy.</p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default UserAgreementPage;
