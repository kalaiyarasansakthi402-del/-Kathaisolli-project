import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { withdrawAdConsent } from '../services/consent';

export const Footer: React.FC = () => {
  return (
    <footer
      id="contact"
      className="border-t border-[#E3DCBA] dark:border-[#124835] bg-[#F3EFE0] dark:bg-[#022C22] mt-24 pt-16 pb-32 sm:pb-28 md:pb-28 text-[#173D2E] dark:text-[#E8F0E2]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-10 mb-12">
          {/* Left Section – Kathaisolli Branding */}
          <div className="space-y-3 max-w-xl">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <img
                src="/mascot.png"
                alt="Kathaisolli Mascot"
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain flex-shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="min-w-0">
                <span className="text-2xl font-black font-serif text-[#064E3B] dark:text-[#A7F3D0] block leading-tight">
                  Kathaisolli
                </span>
                <span className="block text-xs font-semibold font-tamil text-[#166534] dark:text-[#E8F0E2] mt-0.5">
                  கதைசொல்லி · “கற்றலின் கேட்டலே நன்று”
                </span>
              </div>
            </Link>
            <div className="space-y-2 pt-1">
              <h3 className="text-sm sm:text-base font-semibold font-tamil text-[#064E3B] dark:text-[#A7F3D0]">
                “இது புத்தகக் கடை அல்ல; இது ஒரு நூலகம்”
              </h3>
              <p className="text-xs sm:text-sm font-tamil text-[#173D2E]/85 dark:text-stone-300 leading-relaxed max-w-xl text-justify">
                இந்த நூலகத்தில் உள்ள அனைத்து ஒலிப்புத்தகங்களும் வாசகர்கள் இலவசமாக இணையவழியில் கேட்பதற்காக மட்டுமே வழங்கப்படுகின்றன. புத்தகங்களைப் பதிவிறக்கம் செய்தல், நகலெடுத்தல், மறுபதிப்பு செய்தல் அல்லது வணிக நோக்கத்திற்காகப் பயன்படுத்துதல் அனுமதிக்கப்படாது. அனைத்து படைப்புகளின் பதிப்புரிமையும் உரிய உரிமையாளர்களுக்குச் சொந்தமானது. எந்தவொரு படைப்பின் மீதும் எங்களுக்கு உரிமை இருப்பதாகக் கூறப்படுவதில்லை; உரிய அனுமதி அல்லது உரிமம் பெற்றிருக்கும் படைப்புகளைத் தவிர. இதை நாங்கள் வியாபாரம் நோக்கத்திற்காக பயன்படுத்தவில்லை; ஒரு சேவையாகவே செய்கிறோம்.
              </p>
            </div>
          </div>

          {/* Right Section – SUPPORT & LEGAL */}
          <div id="about" className="md:min-w-[260px]">
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#064E3B] dark:text-[#A7F3D0] mb-4 font-serif">
              SUPPORT &amp; LEGAL
            </h4>
            <ul className="space-y-2.5 text-sm font-medium">
              <li>
                <Link
                  to="/about"
                  className="hover:text-[#064E3B] dark:hover:text-[#A7F3D0] hover:underline transition-colors font-tamil"
                >
                  About Us (எங்களைப் பற்றி)
                </Link>
              </li>
              <li>
                <Link
                  to="/disclaimer"
                  className="hover:text-[#064E3B] dark:hover:text-[#A7F3D0] hover:underline transition-colors font-tamil"
                >
                  Disclaimer (பொறுப்புத் துறப்பு)
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="hover:text-[#064E3B] dark:hover:text-[#A7F3D0] hover:underline transition-colors font-tamil"
                >
                  Terms &amp; Conditions (விதிமுறைகள் மற்றும் நிபந்தனைகள்)
                </Link>
              </li>
              <li>
                <Link
                  to="/user-agreement"
                  className="hover:text-[#064E3B] dark:hover:text-[#A7F3D0] hover:underline transition-colors font-tamil"
                >
                  User Agreement (பயனர் ஒப்பந்தம்)
                </Link>
              </li>
              <li>
                <Link
                  to="/copyright-policy"
                  className="hover:text-[#064E3B] dark:hover:text-[#A7F3D0] hover:underline transition-colors font-tamil"
                >
                  Copyright Policy (பதிப்புரிமைக் கொள்கை)
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="hover:text-[#064E3B] dark:hover:text-[#A7F3D0] hover:underline transition-colors font-tamil"
                >
                  Privacy Policy (தனியுரிமைக் கொள்கை)
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="hover:text-[#064E3B] dark:hover:text-[#A7F3D0] hover:underline transition-colors font-tamil"
                >
                  Contact Us (எங்களைத் தொடர்புகொள்ள)
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => withdrawAdConsent()}
                  className="hover:text-[#064E3B] dark:hover:text-[#A7F3D0] hover:underline transition-colors text-left"
                >
                  Ad &amp; Cookie Preferences
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-[#E3DCBA] dark:border-[#124835] flex flex-col sm:flex-row items-center justify-between text-xs text-[#173D2E]/70 dark:text-stone-400 gap-4">
          <p>© 2026 Kathaisolli. Crafted with pride by Anzles. All rights reserved.</p>
          <p className="flex items-center gap-1.5 font-tamil font-medium">
            <span>தமிழர்களின் பெருமைமிகு கதைக் கருவூலம்</span>
            <Heart className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
