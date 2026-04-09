export type CamelCategory = 'source' | 'sink' | 'routing' | 'transformation' | 'error' | 'misc'

export interface PropertyDef {
  name: string
  label: string
  type: 'string' | 'number' | 'boolean' | 'select' | 'textarea'
  defaultValue?: string | number | boolean
  options?: string[]
  required?: boolean
  placeholder?: string
}

export interface CamelComponentDef {
  type: string
  label: string
  icon: string
  category: CamelCategory
  color: string
  description: string
  properties: PropertyDef[]
}

export const CAMEL_COMPONENTS: CamelComponentDef[] = [
  // ── Sources ─────────────────────────────────────────────────────────────────
  {
    type: 'from', label: 'From', icon: '▶', category: 'source', color: '#10b981',
    description: 'Route entry point — consumes messages from an endpoint',
    properties: [
      { name: 'uri', label: 'URI', type: 'string', required: true, placeholder: 'timer:tick?period=5000' },
      { name: 'id', label: 'Route ID', type: 'string', placeholder: 'my-route' },
    ],
  },
  {
    type: 'timer', label: 'Timer', icon: '⏱', category: 'source', color: '#10b981',
    description: 'Fires messages at regular intervals',
    properties: [
      { name: 'timerName', label: 'Timer Name', type: 'string', required: true, placeholder: 'myTimer' },
      { name: 'period', label: 'Period (ms)', type: 'number', defaultValue: 5000 },
      { name: 'delay', label: 'Initial Delay (ms)', type: 'number', defaultValue: 0 },
      { name: 'repeatCount', label: 'Repeat Count', type: 'number', defaultValue: 0 },
    ],
  },
  {
    type: 'file', label: 'File', icon: '📄', category: 'source', color: '#10b981',
    description: 'Reads/writes files from a directory',
    properties: [
      { name: 'directoryName', label: 'Directory', type: 'string', required: true, placeholder: '/tmp/input' },
      { name: 'noop', label: 'Noop (read-only)', type: 'boolean', defaultValue: false },
      { name: 'recursive', label: 'Recursive', type: 'boolean', defaultValue: false },
      { name: 'include', label: 'Include Pattern', type: 'string', placeholder: '.*\\.xml' },
    ],
  },
  {
    type: 'http', label: 'HTTP', icon: '🌐', category: 'source', color: '#10b981',
    description: 'HTTP consumer/producer endpoint',
    properties: [
      { name: 'httpUri', label: 'URI', type: 'string', required: true, placeholder: 'http://api.example.com/endpoint' },
      { name: 'httpMethod', label: 'Method', type: 'select', options: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'], defaultValue: 'GET' },
    ],
  },
  {
    type: 'kafka', label: 'Kafka', icon: '📨', category: 'source', color: '#10b981',
    description: 'Consume/produce messages from Apache Kafka',
    properties: [
      { name: 'topic', label: 'Topic', type: 'string', required: true, placeholder: 'my-topic' },
      { name: 'brokers', label: 'Brokers', type: 'string', required: true, placeholder: 'localhost:9092' },
      { name: 'groupId', label: 'Group ID', type: 'string', placeholder: 'my-group' },
      { name: 'autoOffsetReset', label: 'Auto Offset Reset', type: 'select', options: ['earliest', 'latest', 'none'], defaultValue: 'latest' },
    ],
  },
  {
    type: 'jms', label: 'JMS', icon: '📬', category: 'source', color: '#10b981',
    description: 'Java Message Service endpoint',
    properties: [
      { name: 'destinationType', label: 'Destination Type', type: 'select', options: ['queue', 'topic'], defaultValue: 'queue' },
      { name: 'destinationName', label: 'Destination Name', type: 'string', required: true, placeholder: 'myQueue' },
    ],
  },
  {
    type: 'rest', label: 'REST', icon: '🔗', category: 'source', color: '#10b981',
    description: 'Expose a REST endpoint',
    properties: [
      { name: 'method', label: 'HTTP Method', type: 'select', options: ['get', 'post', 'put', 'delete', 'patch'], defaultValue: 'get' },
      { name: 'path', label: 'Path', type: 'string', required: true, placeholder: '/api/orders/{id}' },
      { name: 'consumes', label: 'Consumes', type: 'string', placeholder: 'application/json' },
      { name: 'produces', label: 'Produces', type: 'string', placeholder: 'application/json' },
    ],
  },

  // ── Sinks ────────────────────────────────────────────────────────────────────
  {
    type: 'to', label: 'To', icon: '⏹', category: 'sink', color: '#f59e0b',
    description: 'Send message to an endpoint',
    properties: [
      { name: 'uri', label: 'URI', type: 'string', required: true, placeholder: 'log:output' },
    ],
  },
  {
    type: 'log', label: 'Log', icon: '📝', category: 'sink', color: '#f59e0b',
    description: 'Log message content',
    properties: [
      { name: 'message', label: 'Message', type: 'string', placeholder: '${body}' },
      { name: 'loggingLevel', label: 'Level', type: 'select', options: ['TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR'], defaultValue: 'INFO' },
      { name: 'logName', label: 'Logger Name', type: 'string', placeholder: 'com.example.MyRoute' },
    ],
  },

  // ── Routing ──────────────────────────────────────────────────────────────────
  {
    type: 'choice', label: 'Choice', icon: '⑂', category: 'routing', color: '#8b5cf6',
    description: 'Content-based router — branch with when/otherwise',
    properties: [
      { name: 'id', label: 'ID', type: 'string', placeholder: 'choice-1' },
    ],
  },
  {
    type: 'when', label: 'When', icon: '❓', category: 'routing', color: '#8b5cf6',
    description: 'Conditional branch of a Choice router',
    properties: [
      { name: 'expression', label: 'Expression', type: 'string', required: true, placeholder: "${header.type} == 'order'" },
      { name: 'expressionLanguage', label: 'Language', type: 'select', options: ['simple', 'xpath', 'jsonpath', 'groovy', 'spel'], defaultValue: 'simple' },
    ],
  },
  {
    type: 'otherwise', label: 'Otherwise', icon: '↩', category: 'routing', color: '#8b5cf6',
    description: 'Default branch of a Choice router',
    properties: [],
  },
  {
    type: 'filter', label: 'Filter', icon: '🔽', category: 'routing', color: '#8b5cf6',
    description: 'Filter messages based on a predicate',
    properties: [
      { name: 'expression', label: 'Expression', type: 'string', required: true, placeholder: '${header.active} == true' },
      { name: 'expressionLanguage', label: 'Language', type: 'select', options: ['simple', 'xpath', 'jsonpath', 'groovy', 'spel'], defaultValue: 'simple' },
    ],
  },
  {
    type: 'split', label: 'Split', icon: '⑃', category: 'routing', color: '#8b5cf6',
    description: 'Split a message into multiple parts',
    properties: [
      { name: 'expression', label: 'Split Expression', type: 'string', required: true, placeholder: '${body}' },
      { name: 'expressionLanguage', label: 'Language', type: 'select', options: ['simple', 'xpath', 'jsonpath', 'tokenize'], defaultValue: 'simple' },
      { name: 'parallelProcessing', label: 'Parallel Processing', type: 'boolean', defaultValue: false },
    ],
  },
  {
    type: 'aggregate', label: 'Aggregate', icon: '⊕', category: 'routing', color: '#8b5cf6',
    description: 'Aggregate multiple messages into one',
    properties: [
      { name: 'correlationExpression', label: 'Correlation Expression', type: 'string', required: true, placeholder: '${header.orderId}' },
      { name: 'completionSize', label: 'Completion Size', type: 'number', placeholder: '10' },
      { name: 'completionTimeout', label: 'Completion Timeout (ms)', type: 'number', placeholder: '5000' },
      { name: 'aggregationStrategy', label: 'Aggregation Strategy', type: 'select', options: ['GroupedBodyAggregationStrategy', 'StringAggregationStrategy', 'custom'], defaultValue: 'GroupedBodyAggregationStrategy' },
    ],
  },
  {
    type: 'multicast', label: 'Multicast', icon: '⑄', category: 'routing', color: '#8b5cf6',
    description: 'Send message to multiple endpoints simultaneously',
    properties: [
      { name: 'parallelProcessing', label: 'Parallel Processing', type: 'boolean', defaultValue: false },
      { name: 'stopOnException', label: 'Stop on Exception', type: 'boolean', defaultValue: false },
    ],
  },
  {
    type: 'recipientList', label: 'Recipient List', icon: '📋', category: 'routing', color: '#8b5cf6',
    description: 'Route to dynamically-determined list of recipients',
    properties: [
      { name: 'expression', label: 'Recipients Expression', type: 'string', required: true, placeholder: '${header.recipients}' },
      { name: 'delimiter', label: 'Delimiter', type: 'string', defaultValue: ',' },
    ],
  },
  {
    type: 'loadBalance', label: 'Load Balance', icon: '⚖', category: 'routing', color: '#8b5cf6',
    description: 'Load balance messages across multiple endpoints',
    properties: [
      { name: 'strategy', label: 'Strategy', type: 'select', options: ['roundRobin', 'random', 'sticky', 'topic', 'failover'], defaultValue: 'roundRobin' },
    ],
  },

  // ── Transformation ───────────────────────────────────────────────────────────
  {
    type: 'setBody', label: 'Set Body', icon: '✏', category: 'transformation', color: '#3b82f6',
    description: 'Set the message body using an expression',
    properties: [
      { name: 'expression', label: 'Expression', type: 'textarea', required: true, placeholder: 'Hello ${header.name}' },
      { name: 'expressionLanguage', label: 'Language', type: 'select', options: ['simple', 'constant', 'groovy', 'spel', 'xpath', 'jsonpath'], defaultValue: 'simple' },
    ],
  },
  {
    type: 'setHeader', label: 'Set Header', icon: '🏷', category: 'transformation', color: '#3b82f6',
    description: 'Set a message header',
    properties: [
      { name: 'headerName', label: 'Header Name', type: 'string', required: true, placeholder: 'myHeader' },
      { name: 'expression', label: 'Expression', type: 'string', required: true, placeholder: 'myValue' },
      { name: 'expressionLanguage', label: 'Language', type: 'select', options: ['simple', 'constant', 'groovy', 'spel'], defaultValue: 'constant' },
    ],
  },
  {
    type: 'removeHeader', label: 'Remove Header', icon: '🗑', category: 'transformation', color: '#3b82f6',
    description: 'Remove a message header',
    properties: [
      { name: 'headerName', label: 'Header Name', type: 'string', required: true, placeholder: 'myHeader' },
    ],
  },
  {
    type: 'transform', label: 'Transform', icon: '⇄', category: 'transformation', color: '#3b82f6',
    description: 'Transform message body using an expression',
    properties: [
      { name: 'expression', label: 'Expression', type: 'textarea', required: true, placeholder: '${body.toUpperCase()}' },
      { name: 'expressionLanguage', label: 'Language', type: 'select', options: ['simple', 'groovy', 'spel', 'constant', 'xpath', 'jsonpath'], defaultValue: 'simple' },
    ],
  },
  {
    type: 'convertBody', label: 'Convert Body', icon: '🔄', category: 'transformation', color: '#3b82f6',
    description: 'Convert body to a different type',
    properties: [
      { name: 'type', label: 'Target Type', type: 'select', options: ['String', 'byte[]', 'InputStream', 'Document', 'Map', 'List'], defaultValue: 'String' },
    ],
  },
  {
    type: 'marshal', label: 'Marshal', icon: '📦', category: 'transformation', color: '#3b82f6',
    description: 'Serialize message to a data format',
    properties: [
      { name: 'dataFormat', label: 'Data Format', type: 'select', options: ['json-jackson', 'xml-jaxb', 'avro', 'protobuf', 'csv', 'bindy'], defaultValue: 'json-jackson' },
    ],
  },
  {
    type: 'unmarshal', label: 'Unmarshal', icon: '📭', category: 'transformation', color: '#3b82f6',
    description: 'Deserialize message from a data format',
    properties: [
      { name: 'dataFormat', label: 'Data Format', type: 'select', options: ['json-jackson', 'xml-jaxb', 'avro', 'protobuf', 'csv', 'bindy'], defaultValue: 'json-jackson' },
    ],
  },

  // ── Error Handling ───────────────────────────────────────────────────────────
  {
    type: 'onException', label: 'On Exception', icon: '⚠', category: 'error', color: '#ef4444',
    description: 'Handle a specific exception type',
    properties: [
      { name: 'exception', label: 'Exception Class', type: 'string', required: true, placeholder: 'java.lang.Exception' },
      { name: 'redeliveryAttempts', label: 'Redelivery Attempts', type: 'number', defaultValue: 3 },
      { name: 'redeliveryDelay', label: 'Redelivery Delay (ms)', type: 'number', defaultValue: 1000 },
      { name: 'handled', label: 'Handled', type: 'boolean', defaultValue: true },
    ],
  },
  {
    type: 'deadLetter', label: 'Dead Letter', icon: '💀', category: 'error', color: '#ef4444',
    description: 'Dead letter channel error handler',
    properties: [
      { name: 'deadLetterUri', label: 'Dead Letter URI', type: 'string', required: true, placeholder: 'log:dead?level=ERROR' },
      { name: 'maximumRedeliveries', label: 'Max Redeliveries', type: 'number', defaultValue: 3 },
      { name: 'redeliveryDelay', label: 'Redelivery Delay (ms)', type: 'number', defaultValue: 1000 },
    ],
  },

  // ── Misc ─────────────────────────────────────────────────────────────────────
  {
    type: 'process', label: 'Process', icon: '⚙', category: 'misc', color: '#64748b',
    description: 'Execute a custom Processor bean',
    properties: [
      { name: 'ref', label: 'Processor Bean', type: 'string', required: true, placeholder: 'myProcessor' },
    ],
  },
  {
    type: 'bean', label: 'Bean', icon: '☕', category: 'misc', color: '#64748b',
    description: 'Invoke a bean method',
    properties: [
      { name: 'ref', label: 'Bean Reference', type: 'string', required: true, placeholder: 'myBean' },
      { name: 'method', label: 'Method', type: 'string', placeholder: 'processOrder' },
    ],
  },
  {
    type: 'delay', label: 'Delay', icon: '⏸', category: 'misc', color: '#64748b',
    description: 'Delay message processing',
    properties: [
      { name: 'expression', label: 'Delay (ms)', type: 'number', defaultValue: 1000 },
    ],
  },
  {
    type: 'throttle', label: 'Throttle', icon: '🚦', category: 'misc', color: '#64748b',
    description: 'Throttle message flow to a maximum rate',
    properties: [
      { name: 'maximumRequestsPerPeriod', label: 'Max Requests/Period', type: 'number', defaultValue: 100 },
      { name: 'timePeriodMillis', label: 'Time Period (ms)', type: 'number', defaultValue: 1000 },
    ],
  },
  {
    type: 'wireTap', label: 'Wire Tap', icon: '🔌', category: 'misc', color: '#64748b',
    description: 'Send a copy of the message to a secondary endpoint',
    properties: [
      { name: 'uri', label: 'Wire Tap URI', type: 'string', required: true, placeholder: 'log:wiretap' },
    ],
  },
]

export const CATEGORIES: { id: CamelCategory; label: string }[] = [
  { id: 'source', label: 'Sources' },
  { id: 'sink', label: 'Sinks' },
  { id: 'routing', label: 'Routing' },
  { id: 'transformation', label: 'Transformation' },
  { id: 'error', label: 'Error Handling' },
  { id: 'misc', label: 'Miscellaneous' },
]

export const getComponentDef = (type: string) =>
  CAMEL_COMPONENTS.find((c) => c.type === type)
