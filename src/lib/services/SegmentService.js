const CustomerRepository = require('../repositories/CustomerRepository');
const SegmentRepository = require('../repositories/SegmentRepository');

function calculateDaysBetween(dateString) {
  if (!dateString) return 999999; // Represents never purchased
  const purchaseDate = new Date(dateString);
  const diffTime = Math.abs(new Date() - purchaseDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

const SegmentService = {
  // Evaluates a single rule condition against a customer
  evaluateRule(customer, rule) {
    const { field, operator, value } = rule;
    let customerValue;

    switch (field) {
      case 'lifetimeValue':
      case 'ltv':
        customerValue = customer.lifetimeValue || 0;
        break;
      case 'orderCount':
        customerValue = customer.orderCount || 0;
        break;
      case 'lastOrderDays':
        customerValue = calculateDaysBetween(customer.lastPurchaseDate);
        break;
      case 'gender':
        customerValue = customer.gender;
        break;
      case 'city':
        customerValue = customer.city;
        break;
      case 'age':
        customerValue = customer.age;
        break;
      case 'acquisitionSource':
        customerValue = customer.acquisitionSource;
        break;
      case 'preferences':
      case 'category':
        customerValue = customer.preferences || [];
        break;
      default:
        customerValue = customer[field];
    }

    const valParsed = parseFloat(value);
    const isNum = !isNaN(valParsed) && typeof customerValue === 'number';

    const compareVal = isNum ? valParsed : value;
    const currentVal = isNum ? customerValue : (customerValue || '');

    switch (operator) {
      case 'greater_than':
      case 'gt':
        return currentVal > compareVal;
      case 'less_than':
      case 'lt':
        return currentVal < compareVal;
      case 'equals':
      case 'eq':
        if (typeof currentVal === 'string') {
          return currentVal.toLowerCase() === String(compareVal).toLowerCase();
        }
        return currentVal == compareVal;
      case 'not_equals':
      case 'ne':
        if (typeof currentVal === 'string') {
          return currentVal.toLowerCase() !== String(compareVal).toLowerCase();
        }
        return currentVal != compareVal;
      case 'contains':
      case 'in':
        if (Array.isArray(currentVal)) {
          return currentVal.some(item => String(item).toLowerCase() === String(compareVal).toLowerCase());
        }
        return String(currentVal).toLowerCase().includes(String(compareVal).toLowerCase());
      default:
        return false;
    }
  },

  // Evaluates a group of rules recursively
  evaluateGroup(customer, group) {
    if (!group) return true;
    
    // Support leaf conditions directly
    if (group.field && group.operator) {
      return this.evaluateRule(customer, group);
    }

    const combinator = group.combinator || group.operator || 'AND';
    const rules = group.rules || [];

    if (rules.length === 0) return true;

    if (combinator === 'AND') {
      return rules.every(rule => this.evaluateGroup(customer, rule));
    } else if (combinator === 'OR') {
      return rules.some(rule => this.evaluateGroup(customer, rule));
    }

    return true;
  },

  // Filters a list of customers based on a rule tree
  filterCustomers(customers, ruleTree) {
    if (!ruleTree || Object.keys(ruleTree).length === 0) return customers;
    return customers.filter(customer => this.evaluateGroup(customer, ruleTree));
  },

  // Core Service Method: Gets customers matching a rule tree
  async getMatchingCustomers(ruleTree) {
    const customers = await CustomerRepository.findAll();
    return this.filterCustomers(customers, ruleTree);
  },

  // Core Service Method: Computes size of segment instantly
  async getAudienceSize(ruleTree) {
    const matching = await this.getMatchingCustomers(ruleTree);
    return matching.length;
  },

  // Saves a new segment or updates an existing one
  async saveSegment({ name, rules, description, queryText }) {
    const existing = await SegmentRepository.findByName(name);
    if (existing) {
      return SegmentRepository.update(existing.id, {
        rules,
        description,
        queryText
      });
    }
    return SegmentRepository.create({
      name,
      rules,
      description,
      queryText
    });
  }
};

module.exports = SegmentService;
