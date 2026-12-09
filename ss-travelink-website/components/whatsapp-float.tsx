import { akapInquiry, site } from '@/lib/site';
import { Icon } from './icons';

export function WhatsAppFloat() {
  return (
    <a className="whatsapp-float" href={akapInquiry} aria-label="Hubungi admin SS Travelink melalui WhatsApp">
      <Icon name="whatsapp" size={21} />
      <span>
        <strong>{site.whatsappNumber ? 'Chat Admin' : 'Hubungi Admin'}</strong>
        <small>{site.whatsappNumber ? 'via WhatsApp' : 'Informasi kontak'}</small>
      </span>
    </a>
  );
}
