import React from 'react';
import * as Icons from 'lucide-react';

interface IconProps {
  name?: string;
  size?: number;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function Icon({ name, size = 16, color, className, style }: IconProps) {
  if (!name) return null;

  const cleanName = name.trim();

  // Função inteligente para detectar se a string é um emoji
  const isEmoji = (str: string) => {
    if (!str) return false;
    const code = str.codePointAt(0);
    if (!code) return false;
    // Caracteres fora da faixa ASCII padrão ou símbolos de tamanho 1 que não sejam letras/números
    return code > 127 || (str.length === 1 && !/^[a-zA-Z0-9]$/.test(str));
  };

  if (isEmoji(cleanName)) {
    return (
      <span
        className={className}
        style={{
          fontSize: `${size}px`,
          lineHeight: 1,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...style,
        }}
      >
        {cleanName}
      </span>
    );
  }

  // Tenta encontrar o ícone no Lucide
  let LucideIcon = (Icons as any)[cleanName];
  
  if (!LucideIcon) {
    // Tenta capitalizar a primeira letra caso tenha sido passado em minúsculo
    const capitalized = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
    LucideIcon = (Icons as any)[capitalized];
  }

  if (!LucideIcon) {
    // Fallback se não encontrar o ícone
    return <Icons.HelpCircle size={size} color={color} className={className} style={style} />;
  }

  return <LucideIcon size={size} color={color} className={className} style={style} />;
}

export default Icon;
