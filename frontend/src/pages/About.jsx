import React from 'react';
import { Info, BookOpen, Layers, CheckCircle } from 'lucide-react';

const About = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight font-sans text-gray-900 dark:text-white flex items-center gap-2">
          <Info className="text-teal-500" /> About The Project
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Under the hood of the House Price Prediction System and the Ames, Iowa Housing Dataset.
        </p>
      </div>

      {/* Dataset Overview */}
      <div className="glass-card rounded-3xl p-8 border border-white/10 space-y-4">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <BookOpen size={20} className="text-teal-500" /> Ames Housing Dataset
        </h3>
        <div className="text-sm text-gray-600 dark:text-gray-300 space-y-3 leading-relaxed">
          <p>
            The dataset was originally compiled by **Dean De Cock** for use in statistics education. It describes residential home sales in Ames, Iowa between 2006 and 2010. It is widely considered a modern and much expanded version of the classic Boston Housing dataset.
          </p>
          <p>
            With **79 explanatory variables** (features) detailing almost every aspect of a home (zoning, size, foundation type, utilities, fireplace counts, garage size, neighborhood area, pool characteristics), the Ames dataset presents a rich, high-dimensional tabular regression challenge.
          </p>
        </div>
        
        {/* Core Engineered Columns */}
        <div className="border-t border-gray-150 dark:border-slate-800/80 pt-4 mt-4">
          <h4 className="text-xs font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider mb-3">
            Custom Feature Engineering Pipeline
          </h4>
          <div className="grid gap-4 sm:grid-cols-2 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex gap-2">
              <CheckCircle size={14} className="text-teal-500 shrink-0 mt-0.5" />
              <p><strong>TotalSF:</strong> Aggregate square footage of above ground living area + first floor + second floor + finished basement size.</p>
            </div>
            <div className="flex gap-2">
              <CheckCircle size={14} className="text-teal-500 shrink-0 mt-0.5" />
              <p><strong>OverallQualScore:</strong> Quality score computed by multiplying Overall Material Quality by Overall Maintenance Condition.</p>
            </div>
            <div className="flex gap-2">
              <CheckCircle size={14} className="text-teal-500 shrink-0 mt-0.5" />
              <p><strong>HouseAge:</strong> Numeric age of the home calculated dynamically relative to the home's transaction sale date.</p>
            </div>
            <div className="flex gap-2">
              <CheckCircle size={14} className="text-teal-500 shrink-0 mt-0.5" />
              <p><strong>TotalBathrooms:</strong> Sum of full bathrooms + half bathrooms scaled by 0.5 (above ground and basement levels combined).</p>
            </div>
          </div>
        </div>
      </div>

      {/* Algorithms Architecture */}
      <div className="glass-card rounded-3xl p-8 border border-white/10 space-y-4">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <Layers size={20} className="text-teal-500" /> Machine Learning Architecture
        </h3>
        
        <div className="text-sm text-gray-600 dark:text-gray-300 space-y-4 leading-relaxed">
          <p>
            Our backend implements an automatic model comparison pipeline which trains and scores 10+ algorithms on validation splits. The candidate regressors are grouped as follows:
          </p>

          <div className="space-y-3 pl-2">
            <div className="border-l-2 border-teal-500 pl-4">
              <h4 className="font-bold text-gray-800 dark:text-white text-sm">1. Linear Models (with Regularization)</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Ordinary Least Squares (Linear Regression), Ridge (L2 shrinkage to handle multi-collinearity), Lasso (L1 regularization for automatic sparse feature selection), and ElasticNet.
              </p>
            </div>

            <div className="border-l-2 border-teal-500 pl-4">
              <h4 className="font-bold text-gray-800 dark:text-white text-sm">2. Tree-based & Ensemble bagging models</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Decision Trees, Random Forests, and Extra Trees Regressors. These combine predictions from hundreds of independent estimators to prevent overfitting and handle non-linear parameters.
              </p>
            </div>

            <div className="border-l-2 border-teal-500 pl-4">
              <h4 className="font-bold text-gray-800 dark:text-white text-sm">3. Gradient Boosting Estimators (State-of-the-Art)</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                XGBoost, LightGBM, and CatBoost Regressors. These models train sequential decision trees, where each tree is specifically optimized to minimize errors made by the previous ensemble members.
              </p>
            </div>

            <div className="border-l-2 border-teal-500 pl-4">
              <h4 className="font-bold text-gray-800 dark:text-white text-sm">4. Ensembling Meta-Regressors</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Voting Regressor (averaging predictions of top models) and Stacking Regressor (using predictions of top models as feature inputs to train a final Ridge meta-learner).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
