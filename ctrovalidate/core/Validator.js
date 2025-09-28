// ctrovalidate/src/core/Validator.js

/**
 * @file This is the heart of the Ctrovalidate.js library. The Ctrovalidate class is the main entry point
 * and acts as the orchestra conductor, coordinating the parser, rules engine, and UI manager
 * to create a seamless validation experience. This version is the most advanced, supporting
 * synchronous, asynchronous, conditional, and partial-form validation.
 */

import { Logger, LogLevel } from './Logger.js';
import { UIManager } from './UIManager.js';
import { parseRules } from './RuleParser.js';
import { rules as builtinRules } from '../rules/builtinRules.js';
import { defaultMessages } from '../rules/messages.js';

/**
 * @class Ctrovalidate
 * @description The main class for the validation library.
 */
export class Ctrovalidate {
  /**
   * The form element this instance is attached to.
   * @private
   * @type {HTMLFormElement}
   */
  #form;

  /**
   * The configuration options for this instance.
   * @private
   * @type {object}
   */
  #options;

  /**
   * The logger instance for this validator.
   * @private
   * @type {Logger}
   */
  #logger;

  /**
   * The UI manager instance for handling DOM updates.
   * @private
   * @type {UIManager}
   */
  #uiManager;

  /**
   * An array of all fields within the form that require validation.
   * @private
   * @type {Array<object>}
   */
  #fields = [];

  /**
   * A map to quickly find a field object by its element. This is crucial for performance
   * and for the partial validation feature.
   * @private
   * @type {Map<HTMLElement, object>}
   */
  #fieldMap = new Map();

  static #rules = builtinRules;
  static #asyncRules = {};
  static #messages = defaultMessages;

  /**
   * @constructor
   * @param {HTMLFormElement} formElement - The form element to attach the validator to.
   * @param {object} [options={}] - Configuration options for the instance.
   */
  constructor(formElement, options = {}) {
    if (!formElement || formElement.tagName !== 'FORM') {
      throw new Error('Ctrovalidate requires a valid HTMLFormElement to be initialized.');
    }
    this.#form = formElement;

    this.#options = {
      logLevel: LogLevel.NONE,
      errorClass: 'is-invalid',
      errorMessageClass: 'error-message',
      pendingClass: 'is-validating',
      realTime: true,
      ...options,
    };

    this.#logger = new Logger(this.#options.logLevel);
    this.#uiManager = new UIManager(this.#options);

    this.#logger.info('Validator', 'Initializing Ctrovalidate instance for form:', this.#form);
    this.#discoverFields();
    this.#attachEventListeners();
  }

  /**
   * Scans the form to find all fields and prepares them for validation.
   * @private
   */
  #discoverFields() {
    const fieldsToValidate = this.#form.querySelectorAll('[data-validus-rules]');
    this.#logger.debug('Validator', `Discovered ${fieldsToValidate.length} fields to validate.`);

    fieldsToValidate.forEach(element => {
      const rulesString = element.getAttribute('data-validus-rules');
      
      const fieldObject = {
        element,
        rules: parseRules(rulesString),
        state: { isDirty: false, abortController: null },
      };

      this.#fields.push(fieldObject);
      this.#fieldMap.set(element, fieldObject);
    });
  }

  /**
   * Attaches all necessary event listeners for real-time and conditional validation.
   * @private
   */
  #attachEventListeners() {
    if (!this.#options.realTime) {
      this.#logger.info('Validator', 'Real-time validation is disabled.');
      return;
    }

    this.#logger.info('Validator', 'Real-time validation is enabled. Attaching listeners.');
    this.#fields.forEach(fieldObject => {
      const { element } = fieldObject;

      // Attach listeners to the field itself for real-time validation.
      element.addEventListener('blur', () => {
        this.#logger.debug('Validator', `Blur event on "${element.name}". Validating.`);
        this.#validateField(fieldObject);
        fieldObject.state.isDirty = true;
      });

      element.addEventListener('input', () => {
        if (fieldObject.state.isDirty) {
          this.#logger.debug('Validator', `Input event on dirty field "${element.name}". Validating.`);
          this.#validateField(fieldObject);
        }
      });

      // If this field has a conditional dependency, find its controller and attach a listener.
      const conditionString = element.dataset.validusIf;
      if (conditionString) {
        const controllerName = conditionString.split(':')[0];
        const controllerElement = this.#form.elements[controllerName];
        if (controllerElement) {
          // Listen for changes on the controller field (e.g., a checkbox being ticked).
          controllerElement.addEventListener('change', () => {
            this.#logger.debug('Validator', `Controller "${controllerElement.name}" changed. Re-validating dependent field "${element.name}".`);
            // When the controller changes, we re-validate the dependent field.
            this.#validateField(fieldObject);
          });
        } else {
          this.#logger.warn('Validator', `Could not find controller field with name "${controllerName}" for conditional validation.`);
        }
      }
    });
  }

  /**
   * Checks if a field's dependency condition is currently met.
   * @private
   * @param {object} fieldObject - The field object to check.
   * @returns {boolean} - True if validation is required, false otherwise.
   */
  #isValidationRequired(fieldObject) {
    const conditionString = fieldObject.element.dataset.validusIf;
    if (!conditionString) return true; // No condition means it's always required.

    const [targetName, requiredState] = conditionString.split(':');
    const targetElement = this.#form.elements[targetName];
    if (!targetElement) return false; // If controller doesn't exist, condition fails.

    if (targetElement.type === 'checkbox') {
      return targetElement.checked === (requiredState === 'checked');
    }
    // This could be extended for other types, like 'value=someValue'
    return false;
  }

  /**
   * The core logic for validating a single field, now with dependency checking.
   * @private
   * @param {object} fieldObject - The field object.
   * @returns {Promise<boolean>} - A promise that resolves to true if the field is valid.
   */
  async #validateField(fieldObject) {
    // This is the new, critical first step: check if the field's rules are active.
    if (!this.#isValidationRequired(fieldObject)) {
      this.#logger.debug('Validator', `Dependency for "${fieldObject.element.name}" not met. Skipping validation.`);
      this.#uiManager.clearError(fieldObject.element);
      return true; // If rules are not active, the field is considered valid by default.
    }

    const { element, rules, state } = fieldObject;
    const value = element.type === 'checkbox' ? element.checked : element.value;

    if (state.abortController) {
      state.abortController.abort();
    }

    for (const rule of rules) {
      const syncRuleLogic = Ctrovalidate.#rules[rule.name];
      const asyncRuleLogic = Ctrovalidate.#asyncRules[rule.name];

      if (!syncRuleLogic && !asyncRuleLogic) {
        this.#logger.warn('Validator', `Unknown rule "${rule.name}" used on field:`, element);
        continue;
      }

      let isValid = false;
      if (syncRuleLogic) {
        isValid = syncRuleLogic(value, rule.param, element);
      } else if (asyncRuleLogic) {
        state.abortController = new AbortController();
        this.#uiManager.showPending(element);
        try {
          isValid = await asyncRuleLogic(value, rule.param, element, state.abortController.signal);
        } catch (error) {
          if (error.name === 'AbortError') return true;
          this.#logger.error('Validator', `Async rule "${rule.name}" threw an error.`, error);
          isValid = false;
        } finally {
          this.#uiManager.hidePending(element);
          state.abortController = null;
        }
      }

      if (!isValid) {
        const messageTemplate = Ctrovalidate.#messages[rule.name] || 'Invalid input.';
        const message = messageTemplate.replace('{param}', String(rule.param));
        this.#uiManager.displayError(element, message);
        return false;
      }
    }

    this.#uiManager.clearError(element);
    return true;
  }

  /**
   * The main public method to validate the form.
   * Can validate the entire form or a specific subset of fields.
   * @param {Array<HTMLElement>} [fieldsToValidate=null] - An optional array of field elements to validate. If null, validates all fields.
   * @returns {Promise<boolean>} - A promise that resolves to true if the fields are valid.
   */
  async validate(fieldsToValidate = null) {
    this.#logger.info('Validator', 'Starting validation...');
    
    // This is the key logic for partial form validation.
    // It determines which fields to process based on the provided argument.
    const fieldsToProcess = fieldsToValidate
      ? fieldsToValidate.map(el => this.#fieldMap.get(el)).filter(Boolean)
      : this.#fields;

    this.#logger.debug('Validator', `Validating ${fieldsToProcess.length} fields.`);

    const validationPromises = fieldsToProcess.map(fieldObject => {
      fieldObject.state.isDirty = true;
      return this.#validateField(fieldObject);
    });

    const results = await Promise.all(validationPromises);
    const isFormValid = results.every(isValid => isValid);

    this.#logger.info('Validator', `Validation complete. Is valid: ${isFormValid}`);
    return isFormValid;
  }

  static addRule(name, logic, message) {
    if (typeof name !== 'string' || typeof logic !== 'function' || typeof message !== 'string') {
      console.error('[Ctrovalidate] addRule requires a name (string), logic (function), and message (string).');
      return;
    }
    Ctrovalidate.#rules[name] = logic;
    Ctrovalidate.#messages[name] = message;
  }

  static addAsyncRule(name, logic, message) {
    if (typeof name !== 'string' || typeof logic !== 'function' || typeof message !== 'string') {
      console.error('[Ctrovalidate] addAsyncRule requires a name (string), logic (async function), and message (string).');
      return;
    }
    Ctrovalidate.#asyncRules[name] = logic;
    Ctrovalidate.#messages[name] = message;
  }
}
