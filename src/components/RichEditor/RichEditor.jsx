import React, { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { BubbleMenu, FloatingMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Placeholder } from '@tiptap/extension-placeholder';
import { Markdown } from '@tiptap/markdown';
import styles from './RichEditor.module.css';
import { decodeMarkdownEntities, normalizeMarkdown } from './markdownCodec';

const keepFocus = (event) => event.preventDefault();

export function editorMarkdown(editor) {
  return decodeMarkdownEntities(editor.getMarkdown()).replace(/\s+$/, "");
}

const MenuButton = ({ label, title, active, onClick, style }) => (
  <button
    type="button"
    className={active ? styles.menuButtonActive : styles.menuButton}
    title={title}
    aria-label={title}
    aria-pressed={active}
    style={style}
    onMouseDown={keepFocus}
    onClick={onClick}
  >
    {label}
  </button>
);

const UrlForm = ({ initialUrl, submitLabel, withAlt, onSubmit, onRemove, onCancel }) => {
  const [url, setUrl] = useState(initialUrl);
  const [alt, setAlt] = useState('');
  return (
    <form
      className={styles.urlForm}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (url.trim()) onSubmit(url.trim(), alt.trim());
      }}
    >
      <input
        className={styles.urlInput}
        type="url"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        placeholder="https://"
        aria-label={withAlt ? 'Image URL' : 'Link URL'}
        autoFocus
        onKeyDown={(event) => {
          if (event.key === 'Escape') onCancel();
        }}
      />
      {withAlt && (
        <input
          className={styles.urlInput}
          type="text"
          value={alt}
          onChange={(event) => setAlt(event.target.value)}
          placeholder="Alt text"
          aria-label="Image alt text"
        />
      )}
      <button type="submit" className={styles.menuButton}>{submitLabel}</button>
      {onRemove && (
        <button type="button" className={styles.menuButton} onClick={onRemove}>Remove</button>
      )}
      <button type="button" className={styles.menuButton} onClick={onCancel} aria-label="Cancel">×</button>
    </form>
  );
};

const SelectionMenu = ({ editor }) => {
  const [linkOpen, setLinkOpen] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive('bold'),
      italic: current.isActive('italic'),
      h2: current.isActive('heading', { level: 2 }),
      h3: current.isActive('heading', { level: 3 }),
      link: current.isActive('link'),
      quote: current.isActive('blockquote'),
      code: current.isActive('code'),
      href: current.getAttributes('link').href || '',
      inCodeBlock: current.isActive('codeBlock'),
    }),
  });

  const applyLink = (url) => {
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    setLinkOpen(false);
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkOpen(false);
  };

  return (
    <BubbleMenu
      editor={editor}
      className={styles.menu}
      options={{ placement: 'top', offset: 8 }}
      shouldShow={({ editor: current, from, to, view }) => {
        if (linkOpen && current.view.dom.parentElement?.contains(document.activeElement)) return true;
        if (!view.hasFocus() && !linkOpen) return false;
        if (from === to || current.isActive('codeBlock') || current.isActive('image')) return false;
        return true;
      }}
    >
      {linkOpen ? (
        <UrlForm
          initialUrl={state.href}
          submitLabel="Apply"
          onSubmit={applyLink}
          onRemove={state.link ? removeLink : null}
          onCancel={() => {
            setLinkOpen(false);
            editor.commands.focus();
          }}
        />
      ) : (
        <div role="toolbar" aria-label="Text formatting">
          <MenuButton label="B" title="Bold (Cmd+B / Ctrl+B)" active={state.bold} style={{ fontWeight: 700 }} onClick={() => editor.chain().focus().toggleBold().run()} />
          <MenuButton label="I" title="Italic (Cmd+I / Ctrl+I)" active={state.italic} style={{ fontStyle: 'italic' }} onClick={() => editor.chain().focus().toggleItalic().run()} />
          <MenuButton label="H2" title="Heading 2" active={state.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
          <MenuButton label="H3" title="Heading 3" active={state.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} />
          <MenuButton label="Link" title="Link (Cmd+K / Ctrl+K)" active={state.link} onClick={() => setLinkOpen(true)} />
          <MenuButton label="Quote" title="Quote" active={state.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()} />
          <MenuButton label="</>" title="Inline code" active={state.code} onClick={() => editor.chain().focus().toggleCode().run()} />
        </div>
      )}
    </BubbleMenu>
  );
};

const INSERT_ITEMS = [
  { id: 'h2', label: 'H2', title: 'Heading 2', run: (chain) => chain.toggleHeading({ level: 2 }) },
  { id: 'h3', label: 'H3', title: 'Heading 3', run: (chain) => chain.toggleHeading({ level: 3 }) },
  { id: 'bullet', label: '• List', title: 'Bullet list', run: (chain) => chain.toggleBulletList() },
  { id: 'numbered', label: '1. List', title: 'Numbered list', run: (chain) => chain.toggleOrderedList() },
  { id: 'quote', label: 'Quote', title: 'Quote', run: (chain) => chain.toggleBlockquote() },
  { id: 'codeblock', label: '{ }', title: 'Code block', run: (chain) => chain.toggleCodeBlock() },
  { id: 'divider', label: '―', title: 'Divider', run: (chain) => chain.setHorizontalRule() },
];

const InsertMenu = ({ editor }) => {
  const [open, setOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);

  const close = () => {
    setOpen(false);
    setImageOpen(false);
  };

  const runItem = (item) => {
    item.run(editor.chain().focus()).run();
    close();
  };

  const insertImage = (url, alt) => {
    editor.chain().focus().setImage({ src: url, alt }).run();
    close();
  };

  return (
    <FloatingMenu
      editor={editor}
      className={styles.insertMenu}
      options={{ placement: 'left', offset: 12 }}
      shouldShow={({ editor: current, view, state }) => {
        if ((open || imageOpen) && current.view.dom.parentElement?.contains(document.activeElement)) return true;
        const { $anchor, empty } = state.selection;
        const parent = $anchor.parent;
        const emptyBlock = parent.isTextblock && !parent.type.spec.code && parent.content.size === 0;
        return view.hasFocus() && empty && emptyBlock && $anchor.depth <= 2 && !current.isActive('codeBlock');
      }}
    >
      <button
        type="button"
        className={open ? styles.plusButtonOpen : styles.plusButton}
        title="Insert"
        aria-label="Insert block"
        aria-expanded={open}
        onMouseDown={keepFocus}
        onClick={() => {
          setOpen((prev) => !prev);
          setImageOpen(false);
        }}
      >
        +
      </button>
      {open && !imageOpen && (
        <div className={styles.insertItems} role="toolbar" aria-label="Insert block">
          {INSERT_ITEMS.map((item) => (
            <MenuButton key={item.id} label={item.label} title={item.title} active={false} onClick={() => runItem(item)} />
          ))}
          <MenuButton label="Image" title="Image" active={false} onClick={() => setImageOpen(true)} />
        </div>
      )}
      {open && imageOpen && (
        <UrlForm
          initialUrl=""
          submitLabel="Insert"
          withAlt
          onSubmit={insertImage}
          onCancel={() => {
            setImageOpen(false);
            editor.commands.focus();
          }}
        />
      )}
    </FloatingMenu>
  );
};

const RichEditor = ({ value, onChange, disabled, placeholder, spellCheck = true }) => {
  const lastEmitted = useRef(normalizeMarkdown(value));
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: { openOnClick: false, autolink: false, defaultProtocol: 'https' },
      }),
      Image,
      Placeholder.configure({ placeholder: placeholder || 'Tell your story...' }),
      Markdown,
    ],
    content: value || '',
    contentType: 'markdown',
    editable: !disabled,
    editorProps: {
      attributes: { class: styles.prose, 'aria-label': 'Post body', role: 'textbox', 'aria-multiline': 'true', spellcheck: spellCheck ? 'true' : 'false' },
    },
    onUpdate: ({ editor: current }) => {
      const markdown = editorMarkdown(current);
      lastEmitted.current = normalizeMarkdown(markdown);
      onChangeRef.current(markdown);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const incoming = normalizeMarkdown(value);
    if (incoming === lastEmitted.current) return;
    lastEmitted.current = incoming;
    editor.commands.setContent(value || '', { contentType: 'markdown', emitUpdate: false });
  }, [editor, value]);

  useEffect(() => {
    if (editor) editor.setEditable(!disabled);
  }, [editor, disabled]);

  if (!editor) return <div className={styles.richEditor} />;

  return (
    <div className={styles.richEditor}>
      <SelectionMenu editor={editor} />
      <InsertMenu editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
};

export default RichEditor;
