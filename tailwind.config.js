/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./*.html', './components/*.html', './scripts/pages/*.html', './js/scripts.js'],
  future: { hoverOnlyWhenSupported: true }, // hover не залипает на телефоне после касания
  corePlugins: { container: false }, // свой .container — в src/input.css: поля 103 из 1920
  theme: {
    screens: {
      sm: '576px',
      md: '768px',
      lg: '1000px',
      midlg: '1200px',
      xl: '1300px',
      xxl: '1460px',
      xxxl: '1600px',
      xxxxl: '1700px',
      'max-lg': { max: '999px' },
    },
    container: false,
    extend: {
      opacity: { 8: '0.08', 12: '0.12' },
      transitionDuration: { DEFAULT: '300ms' },
      // Цвета из UI-кита Figma (2413-192) и макетов страниц
      colors: {
        lime: { DEFAULT: '#D6F0B5', active: '#C6E39C', bright: '#C9F787', soft: '#E3F5C7' }, // основной бренда
        ink: { DEFAULT: '#131313', soft: '#2B2B2C', card: '#121212' }, // тёмный текст, тёмные кнопки, карточки
        night: { DEFAULT: '#020202', hero: '#0D0F0D', loader: '#111111' }, // фоны тёмных экранов
        cream: '#F6FDD1', // начало градиента заголовков
        silver: '#BEBEBE', // конец градиента заголовков на «Контактах»
        olive: { DEFAULT: '#2F3B22', light: '#585A49', glass: '#465040' }, // тёмно-зелёные карточки
        paper: { DEFAULT: '#F2F2F2', chip: '#F2F4F0', card: '#FDFCFC' }, // светлые карточки и плашки
        muted: { DEFAULT: '#7B8098', dark: '#6B7078', light: '#8A8A8E' }, // серый текст
        graphite: { DEFAULT: '#333434', deep: '#252525', light: '#3F3F3F' },
        disabled: { DEFAULT: '#8F8F8F', dark: '#3B3B3B' },
        line: '#EBEBEB',
        map: '#1B1B1B',
        star: '#FDB72B',
        // карточки «Контактов»: угол → середина градиента
        green: { DEFAULT: '#9BF31E', deep: '#5E802F' },
        yellow: { DEFAULT: '#FFC700', deep: '#AD8D1A' },
        blue: { DEFAULT: '#009DFF', deep: '#1A5E88' },
        purple: { DEFAULT: '#BF00FF', deep: '#481758' },
      },
      fontFamily: {
        primary: ['"Proxima Nova"', 'Arial', 'sans-serif'],
      },
      fontSize: {
        12: '12px',
        14: '14px',
        15: '15px',
        16: '16px',
        17: '17px',
        18: '18px',
        20: '20px',
        22: '22px',
        30: '30px',
      },
      lineHeight: {
        100: '100%',
        110: '110%',
        115: '115%',
        120: '120%',
        130: '130%',
        135: '135%',
        140: '140%',
        150: '150%',
      },
      spacing: {
        xxs: '4px',
        xs: '8px',
        midsm: '12px',
        sm: '16px',
        midmd: '20px',
        md: '24px',
        lg: '32px',
        xl: '40px',
        xxl: '48px',
      },
      borderRadius: {
        8: '8px',
        12: '12px',
        16: '16px',
        20: '20px',
        24: '24px',
        28: '28px', // верх секций на мобильном
      },
      zIndex: {
        1: '1',
        2: '2',
        3: '3',
        5: '5',
        20: '20',
        100: '100',
        110: '110',
        120: '120',
        200: '200',
      },
    },
  },
  plugins: [],
};
