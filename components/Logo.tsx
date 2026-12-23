import Image from 'next/image'

// Merkset v2. De bestanden hebben witruimte rondom; de negatieve marges lijnen
// het zichtbare logo uit met de rest van de pagina.
export default function Logo({ variant = 'liggend', className = '' }: { variant?: 'liggend' | 'staand'; className?: string }) {
  const staand = variant === 'staand'
  return (
    <div className={`flex items-center ${className}`}>
      <Image
        src={staand ? '/brand/logo-staand-donker.svg' : '/brand/logo-liggend-donker.svg'}
        alt="Body Rock"
        width={staand ? 475 : 614}
        height={staand ? 300 : 165}
        className={staand ? 'h-40 w-auto -my-4' : 'h-14 w-auto -my-3 -ml-3.5'}
        priority
      />
    </div>
  )
}
