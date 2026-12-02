import React, { useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  useEffect(() => {
    document.title = 'தனியுரிமைக் கொள்கை (Privacy Policy) | Kathaisolli';
  }, []);

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 lg:px-8 bg-[#FAF7EE] dark:bg-[#03261C] text-[#173D2E] dark:text-[#F8F5E9] transition-colors">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E8F0E2] dark:bg-[#083325] border border-[#064E3B]/20 text-[#064E3B] dark:text-[#A7F3D0] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-serif text-[#064E3B] dark:text-[#A7F3D0]">
            தனியுரிமைக் கொள்கை (Privacy Policy)
          </h1>
        </div>

        {/* Tamil Privacy Policy (11 Sections) */}
        <section className="bg-white dark:bg-[#083325] p-6 sm:p-8 rounded-3xl border border-[#E3DCBA] dark:border-[#124835] shadow-sm space-y-4 text-sm font-tamil text-[#173D2E]/90 dark:text-stone-200 leading-relaxed text-justify [&_h2]:text-left [&_h3]:text-left">
          <h2 className="text-xl font-bold text-[#064E3B] dark:text-[#A7F3D0]">தனியுரிமைக் கொள்கை</h2>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">1. அறிமுகம்</h3>
            <p>எங்கள் "கதைசொல்லி" எனும் ஒலிப்புத்தக நூலகத்திற்கு வரவேற்கிறோம்.</p>
            <p>எங்கள் செயலி / இணையதளத்தைப் பயன்படுத்தும் வாசகர்கள் மற்றும் உறுப்பினர்களின் தனிப்பட்ட தகவல்களின் பாதுகாப்பு மற்றும் தனியுரிமைக்கு நாங்கள் முக்கியத்துவம் அளிக்கிறோம்.</p>
            <p>இந்தத் தனியுரிமைக் கொள்கை, பயனர்களிடமிருந்து பெறப்படும் தகவல்கள் எவ்வாறு சேகரிக்கப்படுகின்றன, பயன்படுத்தப்படுகின்றன, சேமிக்கப்படுகின்றன மற்றும் பாதுகாக்கப்படுகின்றன என்பதை விளக்குகிறது.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">2. நாங்கள் சேகரிக்கும் தகவல்கள்</h3>
            <p>எங்கள் செயலி / இணையதளத்தைப் பயன்படுத்தும்போது பின்வரும் தகவல்கள் சேகரிக்கப்படலாம்.</p>
            <p className="font-bold">தனிப்பட்ட தகவல்கள் (பயனர் பதிவு வசதி இருந்தால்):</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>பயனரின் பெயர்.</li>
              <li>மின்னஞ்சல் முகவரி.</li>
              <li>தொலைபேசி எண்.</li>
              <li>பயனர் பெயர்.</li>
              <li>கடவுச்சொல் தொடர்பான பாதுகாப்புத் தகவல்கள்.</li>
            </ul>
            <p className="font-bold pt-1">தொழில்நுட்பத் தகவல்கள் (செயலி / இணையதளத்தின் செயல்பாட்டை மேம்படுத்துவதற்காக):</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>IP முகவரி.</li>
              <li>சாதனத்தின் வகை.</li>
              <li>இணைய உலாவியின் விவரங்கள்.</li>
              <li>செயலி / இணையதளத்தைப் பயன்படுத்திய நேரம்.</li>
              <li>பார்வையிட்ட பக்கங்கள்.</li>
              <li>தொழில்நுட்பப் பிழைகள் தொடர்பான விவரங்கள்.</li>
            </ul>
            <p className="font-bold pt-1">பயன்பாட்டுத் தகவல்கள்:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>கேட்கப்பட்ட ஒலிப்புத்தகங்கள்.</li>
              <li>கேட்கப்பட்ட புத்தகங்களின் விவரங்கள்.</li>
              <li>கேட்கும் நேரம் மற்றும் கால அளவு.</li>
              <li>பயனர்களின் செயலி / இணையதளப் பயன்பாட்டு முறை.</li>
            </ul>
            <p>இந்தத் தகவல்கள் செயலி / இணையதளத்தின் செயல்திறன் மற்றும் பயனர் அனுபவத்தை மேம்படுத்துவதற்குப் பயன்படுத்தப்படலாம்.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">3. தகவல்களைப் பயன்படுத்தும் நோக்கம்</h3>
            <p>சேகரிக்கப்படும் தகவல்கள் பின்வரும் நோக்கங்களுக்காகப் பயன்படுத்தப்படலாம்:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>பயனர் கணக்குகளை நிர்வகித்தல்.</li>
              <li>ஒலிப்புத்தகக் கேட்கும் சேவையை வழங்குதல்.</li>
              <li>செயலி / இணையதளத்தின் செயல்பாட்டை மேம்படுத்துதல்.</li>
              <li>தொழில்நுட்பக் குறைபாடுகளைச் சரிசெய்தல்.</li>
              <li>பயனர்களின் கேள்விகள் மற்றும் புகார்களுக்குப் பதிலளித்தல்.</li>
              <li>செயலி / இணையதளப் பாதுகாப்பை உறுதிப்படுத்துதல்.</li>
              <li>மோசடி மற்றும் தவறான பயன்பாட்டைத் தடுத்தல்.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">4. தகவல்களின் பகிர்வு</h3>
            <p>பயனர்களின் தனிப்பட்ட தகவல்களை நாங்கள் விற்பனை செய்யவோ அல்லது அனுமதியின்றி வணிக நோக்கத்திற்காக மூன்றாம் தரப்பினருடன் பகிரவோ மாட்டோம்.</p>
            <p>இருப்பினும், பின்வரும் சூழ்நிலைகளில் தகவல்கள் பகிரப்படலாம்:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>செயலி / இணையதளத்தை இயக்க உதவும் தொழில்நுட்பச் சேவை வழங்குநர்களுடன்.</li>
              <li>சட்டப்படி அதிகாரம் பெற்ற அரசு அல்லது சட்ட அமலாக்க அமைப்புகளுடன்.</li>
              <li>செயலி / இணையதளப் பாதுகாப்பு மற்றும் மோசடி தடுப்பு தொடர்பான தேவைகளுக்காக.</li>
            </ul>
            <p>தேவையான இடங்களில் பொருத்தமான பாதுகாப்பு மற்றும் ஒப்பந்த ஏற்பாடுகள் மேற்கொள்ளப்படும்.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">5. Cookies பயன்பாடு</h3>
            <p>எங்கள் செயலி / இணையதளம் பயனர்களின் அனுபவத்தை மேம்படுத்த Cookies எனப்படும் சிறிய தரவுக் கோப்புகளைப் பயன்படுத்தலாம்.</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>பயனர் விருப்பங்களை நினைவில் வைத்தல்.</li>
              <li>உள்நுழைவு வசதிகளைச் செயல்படுத்துதல்.</li>
              <li>செயலி / இணையதளப் பயன்பட்டைப் பகுப்பாய்வு செய்தல்.</li>
              <li>செயலி / இணையதளத்தின் செயல்திறனை மேம்படுத்துதல்.</li>
            </ul>
            <p>பயனர்கள் தங்களுடைய இணைய உலாவி அமைப்புகள் மூலம் Cookies பயன்பாட்டைக் கட்டுப்படுத்தலாம். சில Cookies-களை முடக்கினால் செயலி / இணையதளத்தின் சில வசதிகள் சரியாகச் செயல்படாமல் போகலாம்.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">6. தகவல்களின் பாதுகாப்பு</h3>
            <p>பயனர்களின் தனிப்பட்ட தகவல்களைப் பாதுகாக்க நியாயமான தொழில்நுட்ப மற்றும் நிர்வாகப் பாதுகாப்பு நடவடிக்கைகளை மேற்கொள்கிறோம்.</p>
            <p>இருப்பினும், இணையத்தின் மூலம் தகவல்களைப் பரிமாறும் எந்தவொரு முறையும் முழுமையாகப் பாதுகாப்பானது என்று உத்தரவாதம் அளிக்க முடியாது.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">7. தகவல்களைச் சேமித்தல்</h3>
            <p>சேகரிக்கப்படும் தகவல்கள் அவை சேகரிக்கப்பட்ட நோக்கத்திற்குத் தேவையான காலம் வரை அல்லது பொருந்தக்கூடிய சட்டங்கள் கோரும் காலம் வரை சேமிக்கப்படும்.</p>
            <p>தேவை முடிவடைந்ததும் சட்டப்பூர்வத் தேவைகளுக்கு உட்பட்டு தகவல்கள் நீக்கப்படவோ அல்லது அடையாளம் காண முடியாத வகையில் மாற்றப்படவோ செய்யப்படும்.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">8. பயனர்களின் தனியுரிமை உரிமைகள்</h3>
            <p>பொருந்தக்கூடிய சட்டங்களுக்கு உட்பட்டு பயனர்கள்:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>தங்களுடைய தனிப்பட்ட தகவல்களைப் பற்றிய விவரங்களைக் கேட்கலாம்.</li>
              <li>தவறான தகவல்களைத் திருத்தக் கோரலாம்.</li>
              <li>குறிப்பிட்ட சூழ்நிலைகளில் தகவல்களை நீக்கக் கோரலாம்.</li>
              <li>வழங்கிய ஒப்புதலைத் திரும்பப் பெறலாம்.</li>
              <li>தனியுரிமை தொடர்பான புகார்களை அளிக்கலாம்.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">9. குழந்தைகளின் தனியுரிமை</h3>
            <p>எங்கள் செயலி / இணையதளத்தைப் பயன்படுத்தும் குழந்தைகளின் தனியுரிமையை நாங்கள் மதிக்கிறோம்.</p>
            <p>பொருந்தக்கூடிய சட்டங்களின்படி குழந்தைகளின் தனிப்பட்ட தகவல்களைச் சேகரிப்பதற்கும் செயலாக்குவதற்கும் தேவையான பெற்றோர் அல்லது சட்டப்பூர்வ பாதுகாவலரின் ஒப்புதல் பெறப்படும்.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">10. மூன்றாம் தரப்பு செயலி / இணையதளங்கள்</h3>
            <p>எங்கள் செயலி / இணையதளத்தில் மூன்றாம் தரப்பு செயலி / இணையதளங்களுக்கான இணைப்புகள் இடம்பெறலாம்.</p>
            <p>அந்த செயலி / இணையதளங்களின் தனியுரிமைக் கொள்கை மற்றும் தகவல் பாதுகாப்பு நடைமுறைகளுக்கு நாங்கள் பொறுப்பேற்க மாட்டோம்.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">11. தனியுரிமைக் கொள்கையில் மாற்றங்கள்</h3>
            <p>இந்தத் தனியுரிமைக் கொள்கையைத் தேவைக்கேற்ப மாற்றவோ புதுப்பிக்கவோ எங்களுக்கு உரிமை உண்டு.</p>
            <p>மாற்றங்கள் செய்யப்பட்டால் புதுப்பிக்கப்பட்ட கொள்கை இந்த செயலி / இணையதளத்தில் வெளியிடப்படும்.</p>
          </div>
        </section>

        {/* English Privacy Policy (11 Sections) */}
        <section className="bg-white dark:bg-[#083325] p-6 sm:p-8 rounded-3xl border border-[#E3DCBA] dark:border-[#124835] shadow-sm space-y-4 text-sm text-[#173D2E]/90 dark:text-stone-200 leading-relaxed text-justify [&_h2]:text-left [&_h3]:text-left">
          <h2 className="text-xl font-bold font-serif text-[#064E3B] dark:text-[#A7F3D0]">PRIVACY POLICY</h2>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">1. Introduction</h3>
            <p>Welcome to our "Kadhaisolli" an Audiobook Library.</p>
            <p>We value the privacy and security of our readers and app/ website users.</p>
            <p>This Privacy Policy explains how we collect, use, store, and protect personal information when users access or use our app/ website.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">2. Information We Collect</h3>
            <p>Depending on the features used on our app/ website, we may collect the following information.</p>
            <p className="font-bold">Personal Information (Where user registration is available):</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Full name.</li>
              <li>Email address.</li>
              <li>Phone number.</li>
              <li>Username.</li>
              <li>Account authentication and security information.</li>
            </ul>
            <p className="font-bold pt-1">Technical Information:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>IP address.</li>
              <li>Device type.</li>
              <li>Browser information.</li>
              <li>App/ website access timestamps.</li>
              <li>Pages visited.</li>
              <li>Technical error information.</li>
            </ul>
            <p className="font-bold pt-1">Usage Information:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Audiobooks accessed or listened to.</li>
              <li>Book titles and listening history.</li>
              <li>Listening duration.</li>
              <li>App/ website usage patterns.</li>
            </ul>
            <p>This information may be used to improve app/ website performance and user experience.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">3. How We Use Your Information</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Managing user accounts.</li>
              <li>Providing online audiobook listening services.</li>
              <li>Improving app/ website functionality.</li>
              <li>Identifying and resolving technical issues.</li>
              <li>Responding to user questions and complaints.</li>
              <li>Maintaining app/ website security.</li>
              <li>Preventing fraudulent or unauthorized activities.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">4. Sharing of Information</h3>
            <p>We do not sell users' personal information or share it with third parties for unauthorized commercial purposes. However, information may be shared in the following circumstances:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>With technical service providers who help operate our app/ website.</li>
              <li>With government authorities or law enforcement agencies when legally required.</li>
              <li>For app/ website security and fraud prevention purposes.</li>
            </ul>
            <p>Appropriate contractual and security safeguards will be implemented where required.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">5. Cookies</h3>
            <p>Our app/ website may use small data files known as Cookies to improve the browsing experience: remember user preferences, support login functionality, analyze app/ website usage, and improve app/ website performance. Users can manage or disable Cookies through their browser settings; however, disabling certain Cookies may affect some features.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">6. Data Security</h3>
            <p>We implement reasonable technical and organizational security measures to protect users' personal information. However, no method of internet transmission or electronic storage can be guaranteed to be completely secure.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">7. Data Retention</h3>
            <p>Personal information will be retained only for as long as necessary to fulfil the purposes for which it was collected or as required under applicable laws. When no longer required, it may be deleted or anonymized, subject to applicable legal requirements.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">8. User Privacy Rights</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Request information about their personal data.</li>
              <li>Request correction of inaccurate information.</li>
              <li>Request deletion of personal information in applicable circumstances.</li>
              <li>Withdraw previously provided consent.</li>
              <li>Submit privacy-related complaints.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">9. Children's Privacy</h3>
            <p>We respect the privacy of children who access our app/ website. Where required under applicable laws, appropriate parental or lawful guardian consent will be obtained before processing children's personal information.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">10. Third-Party Websites</h3>
            <p>Our app/ website may contain links to third-party app/ websites. We are not responsible for the privacy policies, security practices, or content of external app/ websites. Users are encouraged to review their privacy policies independently.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#064E3B] dark:text-white">11. Changes to This Privacy Policy</h3>
            <p>We reserve the right to modify or update this Privacy Policy whenever necessary. Any changes will be published on this app/ website.</p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
