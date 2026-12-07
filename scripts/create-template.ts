import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';

function valueAfter(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

function toCamelCase(id: string): string {
  return id.replace(/-([a-z0-9])/g, (_, character: string) => character.toUpperCase());
}

function toPascalCase(id: string): string {
  const camelCase = toCamelCase(id);
  return camelCase[0].toUpperCase() + camelCase.slice(1);
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function writeNewFile(filePath: string, content: string): Promise<void> {
  if (await exists(filePath)) {
    throw new Error(`Refusing to overwrite existing file: ${filePath}`);
  }
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, content, 'utf8');
}

function manifestEntry(id: string, camelCase: string): string {
  return `  { id: '${id}', templateId: '${id}', registrationModule: '${id}/${camelCase}.register', defaultOutput: 'generated/${id}-email.html' },`;
}

async function addToManifest(root: string, id: string, camelCase: string): Promise<void> {
  const manifestPath = path.join(root, 'src/templates/template-manifest.ts');
  const source = await readFile(manifestPath, 'utf8');
  if (source.includes(`id: '${id}'`)) {
    throw new Error(`Template id "${id}" already exists in the manifest.`);
  }

  const firstImport = "import './claude/claude.register.js';";
  const importStatement = `import './${id}/${camelCase}.register.js';`;
  const manifestMarker = '];\n\nconst manifestById';
  const importIndex = source.indexOf(firstImport);
  const manifestIndex = source.indexOf(manifestMarker);
  if (importIndex === -1 || manifestIndex === -1) {
    throw new Error('Could not find the expected template-manifest insertion points.');
  }

  const withImport = `${source.slice(0, importIndex)}${importStatement}\n${source.slice(importIndex)}`;
  const updated = withImport.replace(manifestMarker, `${manifestEntry(id, camelCase)}\n];\n\nconst manifestById`);
  await writeFile(manifestPath, updated, 'utf8');
}

async function main(): Promise<void> {
  const id = valueAfter('--name');
  if (!id || !/^[a-z][a-z0-9-]*$/.test(id)) {
    throw new Error('Usage: npm run create:template -- --name <kebab-case-id>');
  }

  const root = process.cwd();
  const camelCase = toCamelCase(id);
  const pascalCase = toPascalCase(id);
  const templateDirectory = path.join(root, 'src/templates', id);
  const validatorDirectory = path.join(root, 'src/validation', id);
  const sampleDirectory = path.join(root, 'scripts/samples', id);
  const sampleName = `${camelCase}Data`;

  if (await exists(templateDirectory)) {
    throw new Error(`Template directory already exists: ${templateDirectory}`);
  }

  await writeNewFile(
    path.join(templateDirectory, 'types.ts'),
    `export interface ${pascalCase}EmailData {\n  title: string;\n  body: string;\n}\n`
  );
  await writeNewFile(
    path.join(templateDirectory, 'constants.ts'),
    `export const ${id.replace(/-/g, '_').toUpperCase()}_STYLES = \`\n  body { margin: 0; font-family: Arial, Helvetica, sans-serif; }\n\`;\n`
  );
  await writeNewFile(
    path.join(templateDirectory, 'sections', 'body.section.ts'),
    `import { html, type TemplateResult } from 'lit';\nimport type { ${pascalCase}EmailData } from '../types.js';\n\n/** Renders the template body. */\nexport function renderBodySection(data: ${pascalCase}EmailData): TemplateResult {\n  return html\`<table role="presentation" width="100%"><tr><td><h1>\${data.title}</h1><p>\${data.body}</p></td></tr></table>\`;\n}\n`
  );
  await writeNewFile(
    path.join(templateDirectory, 'index.ts'),
    `import type { TemplateResult } from 'lit';\nimport type { ${pascalCase}EmailData } from './types.js';\nimport { renderBodySection } from './sections/body.section.js';\n\n/** Composer only — sections own all markup. */\nexport function ${camelCase}EmailTemplate(data: ${pascalCase}EmailData): TemplateResult {\n  return renderBodySection(data);\n}\n`
  );
  await writeNewFile(
    path.join(templateDirectory, `${camelCase}.renderer.ts`),
    `import { Renderer } from '../../rendering/renderer.js';\nimport { renderEmailDocument } from '../../rendering/render-email-document.js';\nimport { ${id.replace(/-/g, '_').toUpperCase()}_STYLES } from './constants.js';\nimport { ${camelCase}EmailTemplate } from './index.js';\nimport type { ${pascalCase}EmailData } from './types.js';\n\nexport class ${pascalCase}Renderer extends Renderer<${pascalCase}EmailData> {\n  render(data: ${pascalCase}EmailData): string {\n    return renderEmailDocument(${camelCase}EmailTemplate(data), { title: data.title, styles: ${id.replace(/-/g, '_').toUpperCase()}_STYLES });\n  }\n}\n`
  );
  await writeNewFile(
    path.join(validatorDirectory, `${camelCase}.validator.ts`),
    `import { z } from 'zod';\nimport { parseEmailData } from '../parse.js';\nimport { Validator } from '../validator.js';\nimport type { ${pascalCase}EmailData } from '../../templates/${id}/types.js';\n\nconst schema = z.object({ title: z.string().min(1), body: z.string().min(1) });\n\nexport class ${pascalCase}Validator extends Validator<${pascalCase}EmailData> {\n  validateSchema(data: unknown): data is ${pascalCase}EmailData { return schema.safeParse(data).success; }\n  parse(data: unknown): ${pascalCase}EmailData { return parseEmailData(schema, data, '${pascalCase}'); }\n}\n`
  );
  await writeNewFile(
    path.join(sampleDirectory, `${id}-data.ts`),
    `import type { ${pascalCase}EmailData } from '../../../src/templates/${id}/types.js';\n\nexport const ${sampleName}: ${pascalCase}EmailData = {\n  title: '${pascalCase} email',\n  body: 'Replace this sample content before sending.',\n};\n`
  );
  await writeNewFile(
    path.join(templateDirectory, `${camelCase}.register.ts`),
    `import { templateRegistry } from '../../rendering/template-registry.js';\nimport { ${pascalCase}Renderer } from './${camelCase}.renderer.js';\nimport { ${pascalCase}Validator } from '../../validation/${id}/${camelCase}.validator.js';\nimport { ${sampleName} } from '../../../scripts/samples/${id}/${id}-data.js';\n\ntemplateRegistry.register('${id}', {\n  renderer: new ${pascalCase}Renderer(),\n  validator: new ${pascalCase}Validator(),\n  sampleData: ${sampleName},\n});\n`
  );
  await writeNewFile(
    path.join(templateDirectory, 'sections', 'body.section.test.ts'),
    `import { describe, expect, it } from 'vitest';\nimport { renderFragment } from '../../../test/render-fragment.js';\nimport { ${sampleName} } from '../../../../scripts/samples/${id}/${id}-data.js';\nimport { renderBodySection } from './body.section.js';\n\ndescribe('${id} renderBodySection', () => {\n  it('renders the sample title', () => {\n    expect(renderFragment(renderBodySection(${sampleName}))).toContain(${sampleName}.title);\n  });\n});\n`
  );

  await addToManifest(root, id, camelCase);
  console.log(`Created template "${id}". Run npm run render -- --template ${id} after building.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
