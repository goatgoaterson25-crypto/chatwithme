export function SafeImg({ blobUrl, size=96 }: { blobUrl: string, size?: number }) {
  return <div aria-hidden="true" className="no-leak-img" style={{width:size,height:size,borderRadius:12,backgroundImage:'url('+blobUrl+')',backgroundSize:'cover',backgroundPosition:'center'}} />;
}

export const SafePhoto = SafeImg;
