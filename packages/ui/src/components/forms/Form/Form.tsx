import React from 'react';
import type { FormProps } from './Form.types';
import {Container} from '../../../layouts';
import styles from './Form.module.css';
    
const Form: React.FC<FormProps> = (props) => {
  return (<Container >
    <form className={styles.form} {...props}>
      {props.children}
    </form>
  </Container>);
};

export default Form;