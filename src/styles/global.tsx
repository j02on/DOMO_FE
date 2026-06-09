import { Global, css, useTheme } from '@emotion/react';

export function GlobalStyles() {
  const t = useTheme();
  return (
    <Global
      styles={css`
        *,
        *::before,
        *::after {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        html,
        body,
        #root {
          height: 100%;
        }

        body {
          font-family: ${t.font.family};
          font-size: ${t.font.size.base};
          color: ${t.color.text};
          background: ${t.color.surface};
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          line-height: 1.5;
        }

        a {
          color: inherit;
          text-decoration: none;
        }

        button {
          font-family: inherit;
          cursor: pointer;
          border: none;
          background: none;
        }

        input,
        textarea {
          font-family: inherit;
          color: inherit;
        }

        ul,
        ol {
          list-style: none;
        }

        img {
          display: block;
          max-width: 100%;
        }

        ::placeholder {
          color: ${t.color.placeholder};
        }

        :focus-visible {
          outline: 2px solid ${t.color.primary};
          outline-offset: 2px;
        }

        /* 공통 스크롤바 */
        ::-webkit-scrollbar {
          width: 10px;
          height: 10px;
        }
        ::-webkit-scrollbar-thumb {
          background: ${t.color.borderStrong};
          border-radius: ${t.radius.pill};
          border: 3px solid ${t.color.surface};
        }
      `}
    />
  );
}
