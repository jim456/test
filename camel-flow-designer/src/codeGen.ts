import { Node, Edge } from '@xyflow/react'
import { CamelNodeData } from './components/CamelNode'

export type Format = 'xml' | 'yaml' | 'java'

// Build ordered route paths starting from source nodes
function buildRoutes(nodes: Node[], edges: Edge[]): Node[][] {
  const sourceTypes = new Set(['from', 'timer', 'file', 'kafka', 'jms', 'http', 'rest'])
  const sources = nodes.filter(n => sourceTypes.has((n.data as CamelNodeData).type))
  if (sources.length === 0) return []

  const routes: Node[][] = []
  const visited = new Set<string>()

  const walk = (id: string, path: Node[]) => {
    if (visited.has(id)) return
    visited.add(id)
    const node = nodes.find(n => n.id === id)
    if (!node) return
    path.push(node)
    edges.filter(e => e.source === id).forEach(e => walk(e.target, path))
  }

  sources.forEach(s => {
    const path: Node[] = []
    walk(s.id, path)
    routes.push(path)
  })
  return routes
}

function nodeUri(n: Node): string {
  const d = n.data as CamelNodeData
  const p = d.properties
  switch (d.type) {
    case 'from': case 'to': return (p.uri as string) || 'direct:start'
    case 'timer': return `timer:${p.timerName || 'tick'}?period=${p.period ?? 5000}${p.repeatCount ? `&repeatCount=${p.repeatCount}` : ''}`
    case 'file': return `file:${p.directoryName || '/tmp'}${p.noop ? '?noop=true' : ''}${p.recursive ? (p.noop ? '&recursive=true' : '?recursive=true') : ''}`
    case 'kafka': return `kafka:${p.topic || 'topic'}?brokers=${p.brokers || 'localhost:9092'}${p.groupId ? `&groupId=${p.groupId}` : ''}`
    case 'jms': return `jms:${p.destinationType || 'queue'}:${p.destinationName || 'myQueue'}`
    case 'http': return (p.httpUri as string) || 'http://localhost:8080/api'
    case 'rest': return `rest:${p.method || 'get'}:${p.path || '/api'}`
    default: return d.type
  }
}

// ── XML ──────────────────────────────────────────────────────────────────────

function nodeToXml(n: Node, indent = 4): string {
  const pad = ' '.repeat(indent)
  const d = n.data as CamelNodeData
  const p = d.properties
  const lang = (p.expressionLanguage as string) || 'simple'
  switch (d.type) {
    case 'to': return `${pad}<to uri="${p.uri || 'direct:end'}"/>`
    case 'log': return `${pad}<log message="${p.message || '${body}'}" loggingLevel="${p.loggingLevel || 'INFO'}"${p.logName ? ` logName="${p.logName}"` : ''}/>`
    case 'setBody': return `${pad}<setBody>\n${pad}  <${lang}>${p.expression || ''}</${lang}>\n${pad}</setBody>`
    case 'setHeader': return `${pad}<setHeader name="${p.headerName || 'header'}">\n${pad}  <${lang}>${p.expression || ''}</${lang}>\n${pad}</setHeader>`
    case 'removeHeader': return `${pad}<removeHeader name="${p.headerName || 'header'}"/>`
    case 'transform': return `${pad}<transform>\n${pad}  <${lang}>${p.expression || ''}</${lang}>\n${pad}</transform>`
    case 'convertBody': return `${pad}<convertBodyTo type="${p.type || 'String'}"/>`
    case 'marshal': return `${pad}<marshal>\n${pad}  <${(p.dataFormat as string || 'json-jackson').replace('-', '')} prettyPrint="false"/>\n${pad}</marshal>`
    case 'unmarshal': return `${pad}<unmarshal>\n${pad}  <${(p.dataFormat as string || 'json-jackson').replace('-', '')}/>\n${pad}</unmarshal>`
    case 'filter': return `${pad}<filter>\n${pad}  <${lang}>${p.expression || ''}</${lang}>\n${pad}</filter>`
    case 'choice': return `${pad}<choice>\n${pad}  <!-- when / otherwise branches -->\n${pad}</choice>`
    case 'when': return `${pad}<when>\n${pad}  <${lang}>${p.expression || ''}</${lang}>\n${pad}</when>`
    case 'otherwise': return `${pad}<otherwise/>`
    case 'split': return `${pad}<split${p.parallelProcessing ? ' parallelProcessing="true"' : ''}>\n${pad}  <${lang}>${p.expression || ''}</${lang}>\n${pad}</split>`
    case 'aggregate': return `${pad}<aggregate completionSize="${p.completionSize || 10}" completionTimeout="${p.completionTimeout || 5000}">\n${pad}  <correlationExpression>\n${pad}    <simple>${p.correlationExpression || ''}</simple>\n${pad}  </correlationExpression>\n${pad}</aggregate>`
    case 'multicast': return `${pad}<multicast${p.parallelProcessing ? ' parallelProcessing="true"' : ''}${p.stopOnException ? ' stopOnException="true"' : ''}/>`
    case 'recipientList': return `${pad}<recipientList delimiter="${p.delimiter || ','}">\n${pad}  <simple>${p.expression || ''}</simple>\n${pad}</recipientList>`
    case 'loadBalance': return `${pad}<loadBalance>\n${pad}  <${p.strategy || 'roundRobin'}/>\n${pad}</loadBalance>`
    case 'process': return `${pad}<process ref="${p.ref || 'myProcessor'}"/>`
    case 'bean': return `${pad}<bean ref="${p.ref || 'myBean'}"${p.method ? ` method="${p.method}"` : ''}/>`
    case 'delay': return `${pad}<delay>\n${pad}  <constant>${p.expression || 1000}</constant>\n${pad}</delay>`
    case 'throttle': return `${pad}<throttle timePeriodMillis="${p.timePeriodMillis || 1000}">\n${pad}  <constant>${p.maximumRequestsPerPeriod || 100}</constant>\n${pad}</throttle>`
    case 'wireTap': return `${pad}<wireTap uri="${p.uri || 'log:wiretap'}"/>`
    case 'onException': return `${pad}<onException>\n${pad}  <exception>${p.exception || 'java.lang.Exception'}</exception>\n${pad}  <redeliveryPolicy maximumRedeliveries="${p.redeliveryAttempts || 3}" redeliveryDelay="${p.redeliveryDelay || 1000}"/>\n${pad}  <handled><constant>${p.handled !== false}</constant></handled>\n${pad}</onException>`
    case 'deadLetter': return `${pad}<errorHandler type="DeadLetterChannel" deadLetterUri="${p.deadLetterUri || 'log:dead?level=ERROR'}">\n${pad}  <redeliveryPolicy maximumRedeliveries="${p.maximumRedeliveries || 3}" redeliveryDelay="${p.redeliveryDelay || 1000}"/>\n${pad}</errorHandler>`
    default: return `${pad}<!-- ${d.type} -->`
  }
}

function generateXml(routes: Node[][]): string {
  if (!routes.length) return '<!-- Add a source component (From, Timer, Kafka…) to start a route -->'
  const routeXmls = routes.map((route, i) => {
    const from = route[0]
    const d = from.data as CamelNodeData
    const routeId = (d.properties.id as string) || `route-${i + 1}`
    const steps = route.slice(1).map(n => nodeToXml(n)).join('\n')
    return `  <route id="${routeId}">\n    <from uri="${nodeUri(from)}"/>\n${steps}\n  </route>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<routes xmlns="http://camel.apache.org/schema/spring">

${routeXmls.join('\n\n')}

</routes>`
}

// ── YAML ─────────────────────────────────────────────────────────────────────

function nodeToYaml(n: Node, indent = 6): string {
  const pad = ' '.repeat(indent)
  const d = n.data as CamelNodeData
  const p = d.properties
  const lang = (p.expressionLanguage as string) || 'simple'
  switch (d.type) {
    case 'to': return `${pad}- to:\n${pad}    uri: "${p.uri || 'direct:end'}"`
    case 'log': return `${pad}- log:\n${pad}    message: "${p.message || '${body}'}"\n${pad}    loggingLevel: ${p.loggingLevel || 'INFO'}`
    case 'setBody': return `${pad}- setBody:\n${pad}    ${lang}:\n${pad}      expression: "${p.expression || ''}"`
    case 'setHeader': return `${pad}- setHeader:\n${pad}    name: "${p.headerName || 'header'}"\n${pad}    ${lang}:\n${pad}      expression: "${p.expression || ''}"`
    case 'removeHeader': return `${pad}- removeHeader:\n${pad}    name: "${p.headerName || 'header'}"`
    case 'transform': return `${pad}- transform:\n${pad}    ${lang}:\n${pad}      expression: "${p.expression || ''}"`
    case 'filter': return `${pad}- filter:\n${pad}    ${lang}:\n${pad}      expression: "${p.expression || ''}"`
    case 'marshal': return `${pad}- marshal:\n${pad}    ${(p.dataFormat as string || 'json-jackson').replace('-', '')}: {}`
    case 'unmarshal': return `${pad}- unmarshal:\n${pad}    ${(p.dataFormat as string || 'json-jackson').replace('-', '')}: {}`
    case 'split': return `${pad}- split:\n${pad}    ${lang}:\n${pad}      expression: "${p.expression || ''}"\n${pad}    parallelProcessing: ${Boolean(p.parallelProcessing)}`
    case 'aggregate': return `${pad}- aggregate:\n${pad}    correlationExpression:\n${pad}      simple: "${p.correlationExpression || ''}"\n${pad}    completionSize: ${p.completionSize || 10}\n${pad}    completionTimeout: ${p.completionTimeout || 5000}`
    case 'process': return `${pad}- process:\n${pad}    ref: "${p.ref || 'myProcessor'}"`
    case 'bean': return `${pad}- bean:\n${pad}    ref: "${p.ref || 'myBean'}"${p.method ? `\n${pad}    method: "${p.method}"` : ''}`
    case 'choice': return `${pad}- choice:\n${pad}    when: []\n${pad}    otherwise: {}`
    case 'delay': return `${pad}- delay:\n${pad}    constant: ${p.expression || 1000}`
    case 'throttle': return `${pad}- throttle:\n${pad}    maximumRequestsPerPeriod: ${p.maximumRequestsPerPeriod || 100}\n${pad}    timePeriodMillis: ${p.timePeriodMillis || 1000}`
    case 'wireTap': return `${pad}- wireTap:\n${pad}    uri: "${p.uri || 'log:wiretap'}"`
    default: return `${pad}- # ${d.type}`
  }
}

function generateYaml(routes: Node[][]): string {
  if (!routes.length) return '# Add a source component (From, Timer, Kafka…) to start a route'
  const routeYamls = routes.map((route, i) => {
    const from = route[0]
    const d = from.data as CamelNodeData
    const routeId = (d.properties.id as string) || `route-${i + 1}`
    const steps = route.slice(1).map(n => nodeToYaml(n)).join('\n')
    return `- route:\n    id: ${routeId}\n    from:\n      uri: "${nodeUri(from)}"\n    steps:\n${steps || '      - # add steps'}`
  })
  return `# Apache Camel YAML DSL — generated by Camel Flow Designer\n\n${routeYamls.join('\n\n')}`
}

// ── Java DSL ─────────────────────────────────────────────────────────────────

function nodeToJava(n: Node): string {
  const d = n.data as CamelNodeData
  const p = d.properties
  const lang = (p.expressionLanguage as string) || 'simple'
  const em = lang === 'xpath' ? 'xpath' : lang === 'jsonpath' ? 'jsonpath' : 'simple'
  switch (d.type) {
    case 'to': return `\n            .to("${p.uri || 'direct:end'}")`
    case 'log': return `\n            .log("${p.message || '${body}'}")`
    case 'setBody': return `\n            .setBody().${em}("${p.expression || ''}")`
    case 'setHeader': return `\n            .setHeader("${p.headerName || 'header'}").${em}("${p.expression || ''}")`
    case 'removeHeader': return `\n            .removeHeader("${p.headerName || 'header'}")`
    case 'transform': return `\n            .transform().${em}("${p.expression || ''}")`
    case 'convertBody': return `\n            .convertBodyTo(${p.type || 'String'}.class)`
    case 'marshal': return `\n            .marshal().${(p.dataFormat as string || 'jsonJackson').replace('-', '')}()`
    case 'unmarshal': return `\n            .unmarshal().${(p.dataFormat as string || 'jsonJackson').replace('-', '')}()`
    case 'filter': return `\n            .filter(${em}("${p.expression || ''}"))`
    case 'split': return `\n            .split(${em}("${p.expression || ''}"))\n                .parallelProcessing(${Boolean(p.parallelProcessing)})`
    case 'aggregate': return `\n            .aggregate(simple("${p.correlationExpression || ''}"), new GroupedBodyAggregationStrategy())\n                .completionSize(${p.completionSize || 10})\n                .completionTimeout(${p.completionTimeout || 5000})`
    case 'choice': return `\n            .choice()`
    case 'when': return `\n                .when(${em}("${p.expression || ''}"))`
    case 'otherwise': return `\n                .otherwise()`
    case 'multicast': return `\n            .multicast()${p.parallelProcessing ? '.parallelProcessing()' : ''}`
    case 'recipientList': return `\n            .recipientList(simple("${p.expression || ''}"))`
    case 'loadBalance': return `\n            .loadBalance().${p.strategy || 'roundRobin'}()`
    case 'process': return `\n            .process("${p.ref || 'myProcessor'}")`
    case 'bean': return `\n            .bean("${p.ref || 'myBean'}"${p.method ? `, "${p.method}"` : ''})`
    case 'delay': return `\n            .delay(${p.expression || 1000})`
    case 'throttle': return `\n            .throttle(${p.maximumRequestsPerPeriod || 100}).timePeriodMillis(${p.timePeriodMillis || 1000})`
    case 'wireTap': return `\n            .wireTap("${p.uri || 'log:wiretap'}")`
    default: return `\n            /* ${d.type} */`
  }
}

function generateJava(routes: Node[][]): string {
  if (!routes.length) return '// Add a source component (From, Timer, Kafka…) to start a route'
  const routeJavas = routes.map((route, i) => {
    const from = route[0]
    const d = from.data as CamelNodeData
    const routeId = (d.properties.id as string) || `route${i + 1}`
    const steps = route.slice(1).map(n => nodeToJava(n)).join('')
    return `        from("${nodeUri(from)}")\n            .routeId("${routeId}")${steps};`
  })
  return `import org.apache.camel.builder.RouteBuilder;

public class GeneratedRouteBuilder extends RouteBuilder {

    @Override
    public void configure() throws Exception {

${routeJavas.join('\n\n')}

    }
}`
}

// ── Public API ────────────────────────────────────────────────────────────────

export function generateCode(nodes: Node[], edges: Edge[], format: Format): string {
  if (!nodes.length) return format === 'java'
    ? '// Drop components onto the canvas to design your Camel route'
    : `# Drop components onto the canvas to design your Camel route`

  const routes = buildRoutes(nodes, edges)
  if (format === 'xml') return generateXml(routes)
  if (format === 'yaml') return generateYaml(routes)
  return generateJava(routes)
}

// ── Syntax highlighting ───────────────────────────────────────────────────────

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function highlight(code: string, format: Format): string {
  const e = esc(code)
  if (format === 'xml') return e
    .replace(/(&lt;\/?[\w-]+)/g, '<span style="color:#60a5fa">$1</span>')
    .replace(/([\w-]+=)/g, '<span style="color:#a78bfa">$1</span>')
    .replace(/("[^"]*")/g, '<span style="color:#34d399">$1</span>')
    .replace(/(&lt;!--.*?--&gt;)/g, '<span style="color:#475569;font-style:italic">$1</span>')
  if (format === 'yaml') return e
    .replace(/^([ ]*)([a-zA-Z][\w-]*):/gm, '$1<span style="color:#60a5fa">$2</span>:')
    .replace(/("[^"]*")/g, '<span style="color:#34d399">$1</span>')
    .replace(/(#.*)/g, '<span style="color:#475569;font-style:italic">$1</span>')
  // java
  return e
    .replace(/\b(import|public|class|extends|void|throws|new|return|Override)\b/g, '<span style="color:#f472b6">$1</span>')
    .replace(/\b(from|to|log|filter|split|choice|when|otherwise|process|bean|marshal|unmarshal|transform|setBody|setHeader|removeHeader|delay|throttle|wireTap|aggregate|multicast|recipientList|loadBalance|configure)\b/g, '<span style="color:#60a5fa">$1</span>')
    .replace(/("[^"]*")/g, '<span style="color:#34d399">$1</span>')
    .replace(/(\/\/.*|\/\*.*?\*\/)/gs, '<span style="color:#475569;font-style:italic">$1</span>')
}
