import Controller from '@ember/controller';
import { action } from '@ember/object';

export default class HomeController extends Controller {
  @action
  greet() {
    alert('Hello from Ember! 👋');
    console.log('Button clicked - this is different from React:');
    console.log('- In React you would use onClick={() => ...}');
    console.log('- In Ember you use @action and {{on "click"}}');
  }
}