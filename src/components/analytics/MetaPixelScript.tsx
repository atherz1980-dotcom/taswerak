"use client";

import Script from "next/script";

export function MetaPixelScript({ pixelId }: { pixelId?: string }) {
  const cleanId = pixelId?.trim();
  if (!cleanId || !/^\d{6,20}$/.test(cleanId)) return null;

  return (
    <Script id={`meta-pixel-${cleanId}`} strategy="afterInteractive">
      {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
      n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
      document,'script','https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', '${cleanId}');
      fbq('track', 'PageView');`}
    </Script>
  );
}
