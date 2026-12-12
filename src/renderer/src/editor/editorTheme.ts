import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { languages } from '@codemirror/language-data'
import { EditorView } from '@codemirror/view'
import { tags as lezerTags } from '@lezer/highlight'
import { markdownFormattingExtensions } from './markdownKeymap'
import { imagePasteExtension } from './imagePaste'

export const darkEditorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#0b0b0d',
      color: '#d2d2d9',
      fontSize: '16px'
    },
    '.cm-scroller': {
      fontFamily:
        "'SF Mono', 'SFMono-Regular', 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Menlo, monospace",
      fontWeight: '400',
      lineHeight: '28px',
      paddingTop: '16px',
      paddingBottom: '64px'
    },
    '.cm-content': {
      caretColor: '#60A5FA',
      paddingLeft: '8px',
      paddingRight: '24px'
    },
    '.cm-gutters': {
      backgroundColor: '#0b0b0d',
      color: 'rgba(105, 105, 116, 0.72)',
      fontSize: '12.5px',
      borderRight: 'none',
      minWidth: '40px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#ededf0'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(28, 29, 36, 0.55)',
      boxShadow: 'inset 2px 0 0 rgba(96, 165, 250, 0.85)'
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(96, 165, 250, 0.25) !important'
    },
    '.cm-cursor': {
      borderLeftColor: '#60A5FA'
    }
  },
  { dark: true }
)

export const lightEditorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#ffffff',
      color: '#32333b',
      fontSize: '16px'
    },
    '.cm-scroller': {
      fontFamily:
        "'SF Mono', 'SFMono-Regular', 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Menlo, monospace",
      fontWeight: '400',
      lineHeight: '28px',
      paddingTop: '16px',
      paddingBottom: '64px'
    },
    '.cm-content': {
      caretColor: '#2563EB',
      paddingLeft: '8px',
      paddingRight: '24px'
    },
    '.cm-gutters': {
      backgroundColor: '#ffffff',
      color: '#9ca3af',
      fontSize: '12.5px',
      borderRight: 'none',
      minWidth: '40px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#16161a'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(37, 99, 235, 0.045)',
      boxShadow: 'inset 2px 0 0 rgba(37, 99, 235, 0.75)'
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(37, 99, 235, 0.18) !important'
    },
    '.cm-cursor': {
      borderLeftColor: '#2563EB'
    }
  },
  { dark: false }
)

const darkHighlightStyle = HighlightStyle.define([
  // Markdown prose
  { tag: lezerTags.heading1, color: '#F472B6', fontWeight: '500', fontSize: '1.15em' },
  { tag: lezerTags.heading2, color: '#F472B6', fontWeight: '500', fontSize: '1.08em' },
  { tag: lezerTags.heading3, color: '#F472B6', fontWeight: '500' },
  { tag: lezerTags.heading, color: '#F472B6', fontWeight: '500' },
  { tag: lezerTags.strong, color: '#60A5FA', fontWeight: '600' },
  { tag: lezerTags.emphasis, color: '#EDEDF0', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#60A5FA', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#60A5FA' },
  { tag: lezerTags.monospace, color: '#34D399' },
  { tag: lezerTags.quote, color: '#94949F', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#60A5FA' },
  { tag: lezerTags.meta, color: '#696974' },

  // Code block syntax (Tokyo Night palette matching Preview)
  { tag: [lezerTags.keyword, lezerTags.modifier], color: '#BB9AF7' },
  { tag: [lezerTags.operator, lezerTags.operatorKeyword], color: '#89DDFF' },
  { tag: [lezerTags.string, lezerTags.special(lezerTags.string)], color: '#9ECE6A' },
  { tag: [lezerTags.regexp, lezerTags.escape], color: '#B4F9F8' },
  { tag: [lezerTags.number, lezerTags.bool, lezerTags.null, lezerTags.atom], color: '#FF9E64' },
  {
    tag: [
      lezerTags.function(lezerTags.variableName),
      lezerTags.function(lezerTags.propertyName)
    ],
    color: '#7AA2F7'
  },
  { tag: [lezerTags.typeName, lezerTags.className, lezerTags.namespace], color: '#2AC3DE' },
  { tag: [lezerTags.propertyName, lezerTags.attributeName], color: '#73DACA' },
  { tag: lezerTags.variableName, color: '#C0CAF5' },
  { tag: lezerTags.definition(lezerTags.variableName), color: '#E0AF68' },
  { tag: [lezerTags.tagName, lezerTags.labelName], color: '#F7768E' },
  { tag: [lezerTags.bracket, lezerTags.angleBracket, lezerTags.punctuation], color: '#9AA5CE' },
  {
    tag: [lezerTags.comment, lezerTags.lineComment, lezerTags.blockComment],
    color: '#696974',
    fontStyle: 'italic'
  }
])

const lightHighlightStyle = HighlightStyle.define([
  // Markdown prose
  { tag: lezerTags.heading1, color: '#DB2777', fontWeight: '600', fontSize: '1.15em' },
  { tag: lezerTags.heading2, color: '#DB2777', fontWeight: '600', fontSize: '1.08em' },
  { tag: lezerTags.heading3, color: '#DB2777', fontWeight: '600' },
  { tag: lezerTags.heading, color: '#DB2777', fontWeight: '600' },
  { tag: lezerTags.strong, color: '#2563EB', fontWeight: '600' },
  { tag: lezerTags.emphasis, color: '#16161A', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#2563EB', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#2563EB' },
  { tag: lezerTags.monospace, color: '#059669' },
  { tag: lezerTags.quote, color: '#62636F', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#2563EB' },
  { tag: lezerTags.meta, color: '#8C8D99' },

  // Code block syntax (clean Light palette)
  { tag: [lezerTags.keyword, lezerTags.modifier], color: '#7C3AED' },
  { tag: [lezerTags.operator, lezerTags.operatorKeyword], color: '#0284C7' },
  { tag: [lezerTags.string, lezerTags.special(lezerTags.string)], color: '#15803D' },
  { tag: [lezerTags.regexp, lezerTags.escape], color: '#0F766E' },
  { tag: [lezerTags.number, lezerTags.bool, lezerTags.null, lezerTags.atom], color: '#C2410C' },
  {
    tag: [
      lezerTags.function(lezerTags.variableName),
      lezerTags.function(lezerTags.propertyName)
    ],
    color: '#2563EB'
  },
  { tag: [lezerTags.typeName, lezerTags.className, lezerTags.namespace], color: '#0E7490' },
  { tag: [lezerTags.propertyName, lezerTags.attributeName], color: '#047857' },
  { tag: lezerTags.variableName, color: '#1E293B' },
  { tag: lezerTags.definition(lezerTags.variableName), color: '#B45309' },
  { tag: [lezerTags.tagName, lezerTags.labelName], color: '#BE123C' },
  { tag: [lezerTags.bracket, lezerTags.angleBracket, lezerTags.punctuation], color: '#64748B' },
  {
    tag: [lezerTags.comment, lezerTags.lineComment, lezerTags.blockComment],
    color: '#8C8D99',
    fontStyle: 'italic'
  }
])

const markdownSupport = markdown({
  base: markdownLanguage,
  codeLanguages: languages
})

export const darkExtensions = [
  markdownSupport,
  syntaxHighlighting(darkHighlightStyle),
  EditorView.lineWrapping,
  imagePasteExtension,
  ...markdownFormattingExtensions
]

export const lightExtensions = [
  markdownSupport,
  syntaxHighlighting(lightHighlightStyle),
  EditorView.lineWrapping,
  imagePasteExtension,
  ...markdownFormattingExtensions
]
