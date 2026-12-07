# MDX component reference

All listed names are registered by `src/components/mdx/index.ts`. Use them directly in article MDX. Only local asset imports are necessary. The full working showcase lives at `src/content/blog/component-reference/index.mdx` and is rendered at `/blog/component-reference/` during `npm run dev`. Optional properties are marked `?`; unspecified strings have no default unless shown.

## Callouts and academic blocks

| Components | Properties | Defaults |
| --- | --- | --- |
| `Note`, `Tip`, `Warning`, `Important` | `title?: string`, `id?: string`, `number?: string \| number`; body slot | Component name supplies the label |
| `Definition`, `Theorem`, `Lemma`, `Algorithm` | Same properties; body slot | Thin academic rules; no automatic numbering |
| `Proof` | Same properties; body slot | End-of-proof square |
| `Details` | `title: string`, `open?: boolean`; body slot | `open=false` |

```mdx
<Note title="Context">The data are synthetic.</Note>
<Tip>Normalize inputs before comparing runs.</Tip>
<Warning>This operation is expensive.</Warning>
<Important>Assume independent observations.</Important>
<Definition title="Gradient" id="gradient">A vector of partial derivatives.</Definition>
<Theorem title="Convergence" number={1} id="convergence">Statement.</Theorem>
<Proof>Demonstration.</Proof>
<Lemma number={1}>Supporting result.</Lemma>
<Algorithm title="A procedure" number={1}>Ordered steps.</Algorithm>
<Details title="Derivation">Additional mathematics.</Details>
```

Use explicit `id` values for stable links and explicit numbers when a publication needs numbering across chapters.

## Code, tabs, and terminals

Fenced blocks support `title="file.py"`, `numbers`, `{2-4,7}`, and `expand`. Use the usual language identifier; Python, Rust, Go, TS/JS, C/C++, Java, SQL, shell, JSON, YAML, HTML, CSS, assembly, and diff are handled by Shiki. Light and dark themes are generated at build time. Lines scroll horizontally; copy controls are added by the article script.

| Component | Properties | Defaults |
| --- | --- | --- |
| `CodeTabs` | `CodeTab` children | First tab active; arrow/Home/End keyboard navigation |
| `CodeTab` | `label: string`; fenced-code slot | No default label |
| `Terminal` | `title?: string`; body slot | `title="Terminal"`; display-only, with copy |

````mdx
<CodeTabs><CodeTab label="Python">

```python title="hello.py" numbers {1}
print("Hello")
```

</CodeTab><CodeTab label="Rust">

```rust
fn main() { println!("Hello"); }
```

</CodeTab></CodeTabs>

<Terminal title="Install">
<span className="prompt">$ pip install numpy</span><br/>
<span className="success">Installation complete.</span><br/>
<span className="error">Example error message.</span>
</Terminal>
````

Use explicit `<br/>` line breaks or a plain preformatted string in the terminal slot. Text is never evaluated as a command.

## Math

Use `$O(n\log n)$` inline and display math between `$$` markers on separate lines. `remark-math` and `rehype-katex` render accessible HTML/MathML at build time. Matrices, integrals, aligned equations, Greek notation, and optimization expressions follow KaTeX syntax. No remote service or client math renderer is required.

## Figures

| Component | Properties | Defaults |
| --- | --- | --- |
| `Figure` | `src: string \| ImageMetadata`, `alt: string`, `caption?: string`, `align?: 'left' \| 'right' \| 'center' \| 'full'`, `width?: string`, `zoom?: boolean`, `numbered?: boolean` | `align='center'`, `zoom=false`, `numbered=false`; widths allow numeric `%`, `px`, or `rem` |
| `FigureGrid` | Figure children | Responsive columns, stacked when space is limited |

```mdx
import architecture from './assets/architecture.svg';

<Figure src={architecture} alt="Three processing stages" caption="Architecture" align="right" width="45%" zoom numbered />
<FigureGrid>
  <Figure src={architecture} alt="Baseline architecture" caption="Before" />
  <Figure src={architecture} alt="Revised architecture" caption="After" />
</FigureGrid>
```

Imported images use Astro Image with responsive widths and intrinsic dimensions. String URLs render ordinary lazy images. Floats become full-width figures on mobile. Numbering is CSS-based within the article. Zoom opens a native dialog; Escape closes it and focus returns to the image control.

## PDFs

`PDFViewer`: `src: string`, `title: string`, `height?: number=650`. Supports previous/next page, zoom, current/total pages, fullscreen, download, and original-file fallback. PDF.js and its local worker load after an explicit click. The original PDF is the accessible selectable-text alternative to the canvas.

```mdx
import appendix from './assets/appendix.pdf?url';

<PDFViewer src={appendix} title="Supplementary derivation" height={500} />
```

## Editorial links

| Component | Properties | Defaults |
| --- | --- | --- |
| `LinkButton` | `href: string`, `variant?: 'primary' \| 'secondary' \| 'outline' \| 'minimal'`, `color?: 'blue' \| 'neutral'`, `icon?: 'github' \| 'download' \| 'external'`, `download?: boolean \| string`; label slot | `variant='primary'`, `color='blue'` |
| `ButtonGroup` | LinkButton children | Wrapping row |
| `LinkCard` | `href: string`, `title: string`, `description?: string`, `domain?: string` | Domain derived from URL |

```mdx
<ButtonGroup>
  <LinkButton href="https://github.com/withastro/astro" variant="outline" icon="github">Source code</LinkButton>
  <LinkButton href="/documents/fieldnotes-sample.pdf" download>Download note</LinkButton>
</ButtonGroup>
<LinkCard href="https://docs.astro.build/" title="Astro documentation" description="Framework reference" />
```

Only HTTP(S), internal paths, anchors, and mailto protocols are accepted by LinkButton. LinkCard requires an absolute HTTP(S) URL. Metadata is authored, never fetched at runtime.

## GitHub

| Component | Properties | Defaults |
| --- | --- | --- |
| `GitHubRepo` | `repo: 'owner/repo'`, `description?: string` | Static source/documentation reference |
| `GitHubRef` | `repo: string`, `kind: 'commit' \| 'pull' \| 'issue' \| 'gist'`, `id: string`, `title?: string` | Label derived from kind and ID |
| `GitHubGist` | `user: string`, `id: hexadecimal string`, `title?: string`, `code?: string`, `lang?: Shiki language` | Static supplied preview plus original link; no third-party scripts |
| `GitHubFile` | `repo: string`, `path: string`, `ref: full commit hash`, `startLine?: number=1`, `endLine?: number`, `code?: string`, `lang?: Shiki language` | Local cache or original-source fallback |

```mdx
<GitHubRepo repo="withastro/astro" description="The Astro framework" />
<GitHubGist user="octocat" id="9257657" title="Gist reference" />
<GitHubRef repo="withastro/astro" kind="issue" id="1" />
<GitHubRef repo="withastro/astro" kind="pull" id="1" />
```

For commits, set `id` to an actual full commit SHA. For gists, the username is the first segment of `repo` and `id` is the actual gist ID. GitHubFile requires an immutable 40- or 64-character hexadecimal hash. Supply `code` for a completely self-contained preview, or prepare a cache:

```bash
node scripts/cache-github.mjs owner/repository FULL_COMMIT_SHA src/main.py
```

The cache is keyed by repository, commit, and path. Copy it to CI explicitly; `.cache/` is ignored by git. No build-time network request is required and failures retain a source link. GitHubGist renders supplied source with Shiki and a link to the original. It never injects third-party scripts or fetches mutable code during a build.

## Third-party embeds

`Embed`: `provider: 'youtube' | 'vimeo' | 'codepen' | 'observable' | 'huggingface' | 'googlemaps'`, `src: string`, `title: string`, `height?: number=400`, `fallbackUrl?: string`. `GoogleMap`: `embedUrl: string`, `title: string`, `height?: number=400`, `fallbackUrl?: string`.

```mdx
<Embed provider="youtube" src="https://www.youtube-nocookie.com/embed/aircAruvnKk" title="Neural networks explained" />
<Embed provider="vimeo" src="https://player.vimeo.com/video/76979871" title="Video" />
<Embed provider="codepen" src="https://codepen.io/chriscoyier/embed/gfdDu" title="Interactive code" />
<Embed provider="observable" src="https://observablehq.com/embed/@d3/bar-chart" title="Bar chart" />
<Embed provider="huggingface" src="https://black-forest-labs-flux-1-schnell.hf.space/" title="Model space" />
<GoogleMap embedUrl="https://www.google.com/maps?q=Madrid&output=embed" title="Madrid" fallbackUrl="https://maps.google.com/?q=Madrid" />
```

Only HTTPS and configured provider-specific hosts and paths are accepted. Content loads after a click. Original links remain usable when a provider disallows embedding, removes a resource, or is offline. No application key is required. Review a new provider explicitly in `Embed.astro` before adding it; never accept arbitrary iframe URLs or HTML.

## Tables and scientific charts

`BenchmarkTable`: `title: string`, `columns: string[]`, `rows: (string | number)[][]`, `sortable?: boolean=true`, `best?: 'min' | 'max'`, `synthetic?: boolean=false`, `csv?: boolean=true`. Numeric cells align right. Best values are selected per numeric column; omit `best` when columns have mixed optimization directions. Clicking a header sorts and updates `aria-sort`. Units belong in column labels. CSV uses quoted, escaped cell values.

```mdx
<BenchmarkTable title="Illustrative latency" columns={['Model','Latency (ms)']} rows={[["A",12.4],["B",8.1]]} best="min" synthetic />
```

`Chart`: `title: string`, `data: {x:number;y:number}[]`, `type?: 'line' | 'scatter' | 'bar' | 'histogram'='line'`, `xLabel?: string='Step'`, `yLabel?: string='Value'`, `label?: string='Series'`. Use local JSON imports or inline data. Charts render SVG without client dependencies. Each mark has a native title tooltip; a collapsible HTML data table provides the accessible fallback. Time series use numerical timestamps or relative times and explicit units. Histograms accept precomputed bin centers and counts, rather than silently choosing a binning algorithm. Training curves and benchmark comparisons use the same component.

```mdx
<Chart title="Training loss (synthetic)" xLabel="Epoch" yLabel="Loss" label="Training" data={[{x:0,y:4},{x:1,y:2},{x:2,y:1}]} />
<Chart title="Observations" type="scatter" data={[{x:1,y:2},{x:2,y:3}]} />
<Chart title="Counts" type="bar" data={[{x:1,y:5},{x:2,y:8}]} />
<Chart title="Distribution" type="histogram" xLabel="Bin center" yLabel="Count" data={[{x:1,y:5},{x:2,y:8}]} />
```

## Diagrams and demonstrations

`Mermaid`: `code: string`, `title?: string='Technical diagram'`. The source is visible before a lazy, strict-mode Mermaid renderer replaces it with SVG. Render failures leave the source readable. Use ordinary imported SVG Figures when build-time output is preferred.

```mdx
<Mermaid title="Processing flow" code={'flowchart LR\n A[Input] --> B[Transform]\n B --> C[Output]'} />
<GradientDemo />
<SignalDemo />
```

`GradientDemo` and `SignalDemo` take no props. The first exposes step size, single-step optimization, reset, and an announced state. The second draws a Fourier sum controlled by a native range input. Neither uses a simulation framework. Add future demonstrations as self-contained Astro components with small scripts, then register them in the shared mapping. Keep their computation local, bounded, and user controlled.

## Citations

`Cite`: `id: string`, `number?: number`. Without a number, the reference is numbered in first-citation order. `References`: `items: Reference[]`, with each item containing `id: string`, `title: string`, `authors?: string[]`, `year?: number`, `url?: string`, `doi?: string`, `arxiv?: string`, `bibtex?: string`. URL takes precedence over DOI, then arXiv. Inline citations link to numbered reference entries; backlinks return to the citation. BibTeX metadata enables a copy control.

```mdx
A foundational explanation.<Cite id="paper" number={1} />
<References items={[{id:'paper',title:'Attention Is All You Need',authors:['Vaswani et al.'],year:2017,arxiv:'1706.03762',bibtex:'@article{paper, title={Attention Is All You Need}, year={2017}}'}]} />
```

Keep the reference array in first-citation order. Repeated citations of the same ID receive unique occurrence anchors and share a reference number. Backlinks are populated for every occurrence after the article loads.
